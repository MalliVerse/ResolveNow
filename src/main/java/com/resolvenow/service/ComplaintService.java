package com.resolvenow.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.resolvenow.dto.AssignRequest;
import com.resolvenow.dto.CommentRequest;
import com.resolvenow.dto.CommentResponse;
import com.resolvenow.dto.ComplaintFilter;
import com.resolvenow.dto.ComplaintRequest;
import com.resolvenow.dto.ComplaintResponse;
import com.resolvenow.dto.HistoryResponse;
import com.resolvenow.dto.PriorityRequest;
import com.resolvenow.dto.StatusRequest;
import com.resolvenow.entity.Complaint;
import com.resolvenow.entity.ComplaintComment;
import com.resolvenow.entity.ComplaintHistory;
import com.resolvenow.entity.User;
import com.resolvenow.exception.ApiException;
import com.resolvenow.repository.ComplaintCommentRepository;
import com.resolvenow.repository.ComplaintHistoryRepository;
import com.resolvenow.repository.ComplaintRepository;
import com.resolvenow.repository.NotificationRepository;
import com.resolvenow.repository.UserRepository;

import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;

@Service
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;
    private final ComplaintCommentRepository commentRepository;
    private final ComplaintHistoryRepository historyRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationService notificationService;

    public ComplaintService(
            ComplaintRepository complaintRepository,
            UserRepository userRepository,
            ComplaintCommentRepository commentRepository,
            ComplaintHistoryRepository historyRepository,
            NotificationRepository notificationRepository,
            NotificationService notificationService) {
        this.complaintRepository = complaintRepository;
        this.userRepository = userRepository;
        this.commentRepository = commentRepository;
        this.historyRepository = historyRepository;
        this.notificationRepository = notificationRepository;
        this.notificationService = notificationService;
    }

    // =====================================================================
    // Helpers
    // =====================================================================

    private User actor(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> ApiException.unauthorized("User not found"));
    }

    private boolean isAdmin(User user) {
        return ComplaintRules.ROLE_ADMIN.equals(user.getRole());
    }

    private void requireAdmin(User user) {
        if (!isAdmin(user)) {
            throw ApiException.forbidden("Only admins can perform this action");
        }
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    // Admins can see everything. Employees only see their own complaints;
    // someone else's complaint is reported as "not found".
    private Complaint loadAccessible(Long id, User actor) {
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Complaint not found"));

        if (!isAdmin(actor)) {
            User owner = complaint.getUser();

            if (owner == null || !owner.getId().equals(actor.getId())) {
                throw ApiException.notFound("Complaint not found");
            }
        }

        return complaint;
    }

    private void log(Complaint complaint, User actor, String action, String details) {
        ComplaintHistory entry = new ComplaintHistory();
        entry.setComplaint(complaint);
        entry.setActor(actor);
        entry.setAction(action);
        entry.setDetails(ComplaintRules.shorten(details, 500));
        historyRepository.save(entry);
    }

    // Notify the complaint owner and the assignee, except the actor
    private void notifyParties(Complaint complaint, User actor, String message) {
        Set<Long> notified = new HashSet<>();
        notified.add(actor.getId());

        User owner = complaint.getUser();
        if (owner != null && notified.add(owner.getId())) {
            notificationService.notifyUser(owner, message, complaint.getId());
        }

        User assignee = complaint.getAssignedTo();
        if (assignee != null && notified.add(assignee.getId())) {
            notificationService.notifyUser(assignee, message, complaint.getId());
        }
    }

    private String ref(Complaint complaint) {
        return "#" + complaint.getId() + " \""
                + ComplaintRules.shorten(complaint.getTitle(), 60) + "\"";
    }

    private int priorityRank(String priority) {
        int index = ComplaintRules.PRIORITIES.indexOf(priority);
        // Lower number = more urgent: CRITICAL = 1 ... LOW = 4, unknown last
        return index < 0 ? Integer.MAX_VALUE : ComplaintRules.PRIORITIES.size() - index;
    }

    // =====================================================================
    // Create
    // =====================================================================

    @Transactional
    public ComplaintResponse createComplaint(ComplaintRequest request, String email) {

        User actor = actor(email);

        Complaint complaint = new Complaint();
        complaint.setTitle(request.title().trim());
        complaint.setDescription(request.description().trim());
        complaint.setCategory(ComplaintRules.normalizeCategory(request.category()));
        complaint.setStatus(ComplaintRules.OPEN);

        // Employees cannot choose their own priority; admins can.
        String priority = "MEDIUM";
        if (isAdmin(actor) && hasText(request.priority())) {
            priority = ComplaintRules.normalizePriority(request.priority());
        }
        complaint.setPriority(priority);
        complaint.setUser(actor);

        // createdAt and slaDueAt are set in Complaint.onCreate()
        Complaint saved = complaintRepository.save(complaint);

        log(saved, actor, "CREATED", "Complaint submitted");

        notificationService.notifyAdmins(
                "New complaint " + ref(saved) + " from " + actor.getName(),
                saved.getId(),
                actor.getId());

        return ComplaintMapper.toResponse(saved, LocalDateTime.now());
    }

    // =====================================================================
    // Read
    // =====================================================================

    @Transactional(readOnly = true)
    public List<ComplaintResponse> listComplaints(ComplaintFilter filter, String email) {

        User actor = actor(email);
        boolean admin = isAdmin(actor);
        LocalDateTime now = LocalDateTime.now();

        String q = hasText(filter.q()) ? filter.q().trim() : null;
        String status = hasText(filter.status())
                ? ComplaintRules.normalizeStatus(filter.status()) : null;
        String priority = hasText(filter.priority())
                ? ComplaintRules.normalizePriority(filter.priority()) : null;
        String category = hasText(filter.category())
                ? ComplaintRules.normalizeCategory(filter.category()) : null;
        boolean overdueOnly = Boolean.TRUE.equals(filter.overdue());

        // Assignee filter is only meaningful for admins
        String assignee = admin && hasText(filter.assignee())
                ? filter.assignee().trim() : null;
        Long assigneeId = null;

        if (assignee != null
                && !assignee.equalsIgnoreCase("unassigned")
                && !assignee.equalsIgnoreCase("me")) {
            try {
                assigneeId = Long.parseLong(assignee);
            } catch (NumberFormatException ex) {
                throw ApiException.badRequest("Invalid assignee filter");
            }
        }

        if (assignee != null && assignee.equalsIgnoreCase("me")) {
            assigneeId = actor.getId();
        }

        final String qFinal = q;
        final String statusFinal = status;
        final String priorityFinal = priority;
        final String categoryFinal = category;
        final String assigneeFinal = assignee;
        final Long assigneeIdFinal = assigneeId;
        final Long actorId = actor.getId();
        final LocalDateTime fromTime =
                filter.from() == null ? null : filter.from().atStartOfDay();
        final LocalDateTime toTime =
                filter.to() == null ? null : filter.to().plusDays(1).atStartOfDay();

        Specification<Complaint> spec = (root, query, cb) -> {

            // Load the people in the same query (avoids many small queries)
            if (Complaint.class.equals(query.getResultType())) {
                root.fetch("user", JoinType.LEFT);
                root.fetch("assignedTo", JoinType.LEFT);
            }

            List<Predicate> predicates = new ArrayList<>();

            if (!admin) {
                predicates.add(cb.equal(root.get("user").get("id"), actorId));
            }

            if (qFinal != null) {
                String pattern = "%" + qFinal.toLowerCase(Locale.ROOT) + "%";

                Predicate text = cb.or(
                        cb.like(cb.lower(root.<String>get("title")), pattern),
                        cb.like(cb.lower(root.<String>get("description")), pattern));

                String digits = qFinal.startsWith("#") ? qFinal.substring(1) : qFinal;
                if (digits.matches("\\d{1,18}")) {
                    text = cb.or(text, cb.equal(root.get("id"), Long.parseLong(digits)));
                }

                predicates.add(text);
            }

            if (statusFinal != null) {
                predicates.add(cb.equal(root.get("status"), statusFinal));
            }

            if (priorityFinal != null) {
                predicates.add(cb.equal(root.get("priority"), priorityFinal));
            }

            if (categoryFinal != null) {
                predicates.add(cb.equal(root.get("category"), categoryFinal));
            }

            if (assigneeFinal != null && assigneeFinal.equalsIgnoreCase("unassigned")) {
                predicates.add(cb.isNull(root.get("assignedTo")));
            } else if (assigneeIdFinal != null) {
                predicates.add(cb.equal(root.get("assignedTo").get("id"), assigneeIdFinal));
            }

            if (overdueOnly) {
                predicates.add(cb.lessThan(root.<LocalDateTime>get("slaDueAt"), now));
                predicates.add(cb.not(
                        root.<String>get("status").in(ComplaintRules.DONE_STATUSES)));
            }

            if (fromTime != null) {
                predicates.add(cb.greaterThanOrEqualTo(
                        root.<LocalDateTime>get("createdAt"), fromTime));
            }

            if (toTime != null) {
                predicates.add(cb.lessThan(
                        root.<LocalDateTime>get("createdAt"), toTime));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        List<Complaint> found = new ArrayList<>(
                complaintRepository.findAll(spec, Sort.by(Sort.Direction.DESC, "createdAt")));

        Comparator<Complaint> newest = Comparator.comparing(
                Complaint::getCreatedAt,
                Comparator.nullsLast(Comparator.<LocalDateTime>reverseOrder()));

        String sort = hasText(filter.sort()) ? filter.sort().trim().toLowerCase(Locale.ROOT) : "newest";

        switch (sort) {
            case "oldest" -> found.sort(Comparator.comparing(
                    Complaint::getCreatedAt,
                    Comparator.nullsLast(Comparator.<LocalDateTime>naturalOrder())));
            case "priority" -> found.sort(
                    Comparator.comparingInt((Complaint c) -> priorityRank(c.getPriority()))
                            .thenComparing(newest));
            case "sla" -> found.sort(
                    Comparator.comparing((Complaint c) -> ComplaintRules.isDone(c.getStatus()))
                            .thenComparing(
                                    Complaint::getSlaDueAt,
                                    Comparator.nullsLast(Comparator.<LocalDateTime>naturalOrder())));
            default -> found.sort(newest);
        }

        return found.stream()
                .map(c -> ComplaintMapper.toResponse(c, now))
                .toList();
    }

    @Transactional(readOnly = true)
    public ComplaintResponse getComplaint(Long id, String email) {
        User actor = actor(email);
        Complaint complaint = loadAccessible(id, actor);
        return ComplaintMapper.toResponse(complaint, LocalDateTime.now());
    }

    // =====================================================================
    // Update
    // =====================================================================

    @Transactional
    public ComplaintResponse updateComplaint(
            Long id, ComplaintRequest request, String email) {

        User actor = actor(email);
        boolean admin = isAdmin(actor);
        Complaint complaint = loadAccessible(id, actor);

        if (!admin && !ComplaintRules.OPEN.equals(complaint.getStatus())) {
            throw ApiException.conflict("Only open complaints can be edited");
        }

        List<String> changes = new ArrayList<>();

        String title = request.title().trim();
        String description = request.description().trim();
        String category = ComplaintRules.normalizeCategory(request.category());

        if (!title.equals(complaint.getTitle())) {
            complaint.setTitle(title);
            changes.add("title");
        }

        if (!description.equals(complaint.getDescription())) {
            complaint.setDescription(description);
            changes.add("description");
        }

        if (!category.equals(complaint.getCategory())) {
            complaint.setCategory(category);
            changes.add("category");
        }

        if (!changes.isEmpty()) {
            log(complaint, actor, "UPDATED", "Updated " + String.join(", ", changes));
        }

        // Only admins can change status and priority
        if (admin) {
            if (hasText(request.status())) {
                String newStatus = ComplaintRules.normalizeStatus(request.status());
                if (!newStatus.equals(complaint.getStatus())) {
                    applyStatus(complaint, actor, newStatus);
                }
            }

            if (hasText(request.priority())) {
                String newPriority = ComplaintRules.normalizePriority(request.priority());
                if (!newPriority.equals(complaint.getPriority())) {
                    applyPriority(complaint, actor, newPriority);
                }
            }
        }

        Complaint saved = complaintRepository.save(complaint);
        return ComplaintMapper.toResponse(saved, LocalDateTime.now());
    }

    @Transactional
    public ComplaintResponse changeStatus(Long id, StatusRequest request, String email) {

        User actor = actor(email);
        boolean admin = isAdmin(actor);
        Complaint complaint = loadAccessible(id, actor);

        String newStatus = ComplaintRules.normalizeStatus(request.status());
        String oldStatus = complaint.getStatus();

        if (newStatus.equals(oldStatus)) {
            return ComplaintMapper.toResponse(complaint, LocalDateTime.now());
        }

        if (!admin) {
            // An employee may confirm (close) or reopen a resolved complaint
            boolean allowed = ComplaintRules.RESOLVED.equals(oldStatus)
                    && (ComplaintRules.CLOSED.equals(newStatus)
                            || ComplaintRules.OPEN.equals(newStatus));

            if (!allowed) {
                throw ApiException.forbidden(
                        "You can only reopen or close a resolved complaint");
            }
        }

        applyStatus(complaint, actor, newStatus);

        if (!admin && complaint.getAssignedTo() == null) {
            notificationService.notifyAdmins(
                    actor.getName() + " changed the status of " + ref(complaint)
                            + " to " + ComplaintRules.label(newStatus),
                    complaint.getId(),
                    actor.getId());
        }

        Complaint saved = complaintRepository.save(complaint);
        return ComplaintMapper.toResponse(saved, LocalDateTime.now());
    }

    @Transactional
    public ComplaintResponse changePriority(
            Long id, PriorityRequest request, String email) {

        User actor = actor(email);
        requireAdmin(actor);
        Complaint complaint = loadAccessible(id, actor);

        String newPriority = ComplaintRules.normalizePriority(request.priority());

        if (!newPriority.equals(complaint.getPriority())) {
            applyPriority(complaint, actor, newPriority);
        }

        Complaint saved = complaintRepository.save(complaint);
        return ComplaintMapper.toResponse(saved, LocalDateTime.now());
    }

    @Transactional
    public ComplaintResponse assign(Long id, AssignRequest request, String email) {

        User actor = actor(email);
        requireAdmin(actor);
        Complaint complaint = loadAccessible(id, actor);

        User newAssignee = null;

        if (request.assigneeId() != null) {
            newAssignee = userRepository.findById(request.assigneeId())
                    .orElseThrow(() -> ApiException.badRequest("Assignee not found"));

            if (!isAdmin(newAssignee)) {
                throw ApiException.badRequest(
                        "Complaints can only be assigned to admin staff");
            }
        }

        User oldAssignee = complaint.getAssignedTo();
        Long oldId = oldAssignee == null ? null : oldAssignee.getId();
        Long newId = newAssignee == null ? null : newAssignee.getId();

        if (Objects.equals(oldId, newId)) {
            return ComplaintMapper.toResponse(complaint, LocalDateTime.now());
        }

        complaint.setAssignedTo(newAssignee);

        String details;
        if (newAssignee == null) {
            details = "Unassigned (was " + oldAssignee.getName() + ")";
        } else if (oldAssignee == null) {
            details = "Assigned to " + newAssignee.getName();
        } else {
            details = "Reassigned from " + oldAssignee.getName()
                    + " to " + newAssignee.getName();
        }

        log(complaint, actor, "ASSIGNED", details);

        Set<Long> notified = new HashSet<>();
        notified.add(actor.getId());

        if (newAssignee != null && notified.add(newAssignee.getId())) {
            notificationService.notifyUser(
                    newAssignee,
                    "Complaint " + ref(complaint) + " was assigned to you",
                    complaint.getId());
        }

        if (oldAssignee != null && notified.add(oldAssignee.getId())) {
            notificationService.notifyUser(
                    oldAssignee,
                    "Complaint " + ref(complaint) + " was taken off your list",
                    complaint.getId());
        }

        User owner = complaint.getUser();
        if (newAssignee != null && owner != null && notified.add(owner.getId())) {
            notificationService.notifyUser(
                    owner,
                    "Your complaint " + ref(complaint) + " is now assigned to "
                            + newAssignee.getName(),
                    complaint.getId());
        }

        Complaint saved = complaintRepository.save(complaint);
        return ComplaintMapper.toResponse(saved, LocalDateTime.now());
    }

    private void applyStatus(Complaint complaint, User actor, String newStatus) {

        String oldStatus = complaint.getStatus();
        LocalDateTime now = LocalDateTime.now();

        complaint.setStatus(newStatus);

        if (ComplaintRules.isDone(newStatus)) {
            if (complaint.getResolvedAt() == null || !ComplaintRules.isDone(oldStatus)) {
                complaint.setResolvedAt(now);
            }
        } else {
            complaint.setResolvedAt(null);
        }

        log(complaint, actor, "STATUS_CHANGED",
                "Status changed from " + ComplaintRules.label(oldStatus)
                        + " to " + ComplaintRules.label(newStatus));

        notifyParties(
                complaint,
                actor,
                "Complaint " + ref(complaint) + " is now "
                        + ComplaintRules.label(newStatus));
    }

    private void applyPriority(Complaint complaint, User actor, String newPriority) {

        String oldPriority = complaint.getPriority();
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime base = complaint.getCreatedAt() != null ? complaint.getCreatedAt() : now;

        complaint.setPriority(newPriority);
        complaint.setSlaDueAt(SlaPolicy.dueAt(base, newPriority));

        // A later deadline gives the SLA monitor a chance to warn again
        if (complaint.getSlaDueAt().isAfter(now)) {
            complaint.setSlaBreachNotified(false);
        }

        log(complaint, actor, "PRIORITY_CHANGED",
                "Priority changed from " + ComplaintRules.label(oldPriority)
                        + " to " + ComplaintRules.label(newPriority)
                        + " (SLA target " + SlaPolicy.hoursFor(newPriority) + "h)");

        notifyParties(
                complaint,
                actor,
                "Priority of " + ref(complaint) + " is now "
                        + ComplaintRules.label(newPriority));
    }

    // =====================================================================
    // Delete
    // =====================================================================

    @Transactional
    public void deleteComplaint(Long id, String email) {

        User actor = actor(email);
        Complaint complaint = loadAccessible(id, actor);

        if (!isAdmin(actor) && !ComplaintRules.OPEN.equals(complaint.getStatus())) {
            throw ApiException.conflict("Only open complaints can be deleted");
        }

        Long complaintId = complaint.getId();

        commentRepository.deleteByComplaintId(complaintId);
        historyRepository.deleteByComplaintId(complaintId);
        notificationRepository.deleteByComplaintId(complaintId);
        complaintRepository.deleteById(complaintId);
    }

    // =====================================================================
    // Comments and history
    // =====================================================================

    @Transactional(readOnly = true)
    public List<CommentResponse> getComments(Long id, String email) {

        User actor = actor(email);
        Complaint complaint = loadAccessible(id, actor);

        List<ComplaintComment> comments = isAdmin(actor)
                ? commentRepository.findByComplaintIdOrderByCreatedAtAscIdAsc(
                        complaint.getId())
                : commentRepository
                        .findByComplaintIdAndInternalNoteFalseOrderByCreatedAtAscIdAsc(
                                complaint.getId());

        return comments.stream().map(ComplaintMapper::toResponse).toList();
    }

    @Transactional
    public CommentResponse addComment(Long id, CommentRequest request, String email) {

        User actor = actor(email);
        boolean admin = isAdmin(actor);
        Complaint complaint = loadAccessible(id, actor);

        if (request.internal() && !admin) {
            throw ApiException.forbidden("Only staff can add internal notes");
        }

        if (!admin && ComplaintRules.CLOSED.equals(complaint.getStatus())) {
            throw ApiException.conflict(
                    "This complaint is closed and no longer accepts comments");
        }

        ComplaintComment comment = new ComplaintComment();
        comment.setComplaint(complaint);
        comment.setAuthor(actor);
        comment.setMessage(request.message().trim());
        comment.setInternalNote(request.internal());

        ComplaintComment saved = commentRepository.save(comment);

        if (request.internal()) {
            // Staff only: tell the assignee, never the employee
            User assignee = complaint.getAssignedTo();
            if (assignee != null && !assignee.getId().equals(actor.getId())) {
                notificationService.notifyUser(
                        assignee,
                        actor.getName() + " added an internal note on " + ref(complaint),
                        complaint.getId());
            }
        } else {
            log(complaint, actor, "COMMENT_ADDED",
                    admin ? "Reply from " + actor.getName()
                            : actor.getName() + " added a comment");

            notifyParties(
                    complaint,
                    actor,
                    actor.getName() + " commented on " + ref(complaint));

            if (!admin && complaint.getAssignedTo() == null) {
                notificationService.notifyAdmins(
                        actor.getName() + " commented on " + ref(complaint),
                        complaint.getId(),
                        actor.getId());
            }
        }

        return ComplaintMapper.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<HistoryResponse> getHistory(Long id, String email) {

        User actor = actor(email);
        Complaint complaint = loadAccessible(id, actor);

        return historyRepository
                .findByComplaintIdOrderByCreatedAtDescIdDesc(complaint.getId())
                .stream()
                .map(ComplaintMapper::toResponse)
                .toList();
    }

    // =====================================================================
    // SLA maintenance (called at startup and by the scheduler)
    // =====================================================================

    // Gives complaints created before SLA tracking a due time
    @Transactional
    public int backfillSla() {

        List<Complaint> legacy = complaintRepository.findWithoutSla();
        LocalDateTime now = LocalDateTime.now();

        for (Complaint complaint : legacy) {
            LocalDateTime base =
                    complaint.getCreatedAt() != null ? complaint.getCreatedAt() : now;

            if (ComplaintRules.isDone(complaint.getStatus())
                    && complaint.getResolvedAt() == null) {
                complaint.setResolvedAt(
                        complaint.getUpdatedAt() != null ? complaint.getUpdatedAt() : base);
            }

            complaint.setSlaDueAt(SlaPolicy.dueAt(base, complaint.getPriority()));
        }

        complaintRepository.saveAll(legacy);
        return legacy.size();
    }

    // Announces newly breached SLAs once per complaint
    @Transactional
    public int checkSlaBreaches() {

        LocalDateTime now = LocalDateTime.now();

        List<Complaint> breached = complaintRepository.findNewlyBreached(
                now, ComplaintRules.DONE_STATUSES);

        for (Complaint complaint : breached) {
            complaint.setSlaBreachNotified(true);

            long hours = SlaPolicy.hoursFor(complaint.getPriority());
            String message = "SLA breached: complaint " + ref(complaint)
                    + " passed its " + hours + "h target";

            User assignee = complaint.getAssignedTo();
            if (assignee != null) {
                notificationService.notifyUser(assignee, message, complaint.getId());
            } else {
                notificationService.notifyAdmins(message, complaint.getId(), null);
            }

            log(complaint, null, "SLA_BREACHED",
                    "The " + hours + "h SLA target was missed");
        }

        complaintRepository.saveAll(breached);
        return breached.size();
    }
}
