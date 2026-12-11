package com.resolvenow.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.resolvenow.dto.NotificationResponse;
import com.resolvenow.entity.Notification;
import com.resolvenow.entity.User;
import com.resolvenow.exception.ApiException;
import com.resolvenow.repository.NotificationRepository;
import com.resolvenow.repository.UserRepository;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(
            NotificationRepository notificationRepository,
            UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    private User userByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> ApiException.unauthorized("User not found"));
    }

    private NotificationResponse toResponse(Notification n) {
        return new NotificationResponse(
                n.getId(),
                n.getMessage(),
                n.getComplaintId(),
                n.isSeen(),
                n.getCreatedAt());
    }

    // ---------- Creating notifications (used by other services) ----------

    @Transactional
    public void notifyUser(User recipient, String message, Long complaintId) {
        if (recipient == null) {
            return;
        }

        Notification notification = new Notification();
        notification.setUser(recipient);
        notification.setMessage(ComplaintRules.shorten(message, 500));
        notification.setComplaintId(complaintId);
        notificationRepository.save(notification);
    }

    // Notify every admin, except the one who triggered the event
    @Transactional
    public void notifyAdmins(String message, Long complaintId, Long excludeUserId) {
        List<User> admins =
                userRepository.findByRoleOrderByNameAsc(ComplaintRules.ROLE_ADMIN);

        for (User admin : admins) {
            if (excludeUserId != null && excludeUserId.equals(admin.getId())) {
                continue;
            }

            notifyUser(admin, message, complaintId);
        }
    }

    // ---------- Reading notifications (used by the API) ----------

    @Transactional(readOnly = true)
    public List<NotificationResponse> list(String email) {
        User user = userByEmail(email);

        return notificationRepository
                .findTop50ByUserIdOrderByCreatedAtDescIdDesc(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public long unreadCount(String email) {
        User user = userByEmail(email);
        return notificationRepository.countByUserIdAndSeenFalse(user.getId());
    }

    @Transactional
    public void markRead(Long id, String email) {
        User user = userByEmail(email);

        Notification notification = notificationRepository
                .findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> ApiException.notFound("Notification not found"));

        notification.setSeen(true);
        notificationRepository.save(notification);
    }

    @Transactional
    public void markAllRead(String email) {
        User user = userByEmail(email);
        notificationRepository.markAllSeen(user.getId());
    }
}
