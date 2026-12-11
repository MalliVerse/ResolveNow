package com.resolvenow.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.resolvenow.dto.AnalyticsResponse;
import com.resolvenow.dto.AnalyticsResponse.TrendPoint;
import com.resolvenow.dto.AnalyticsResponse.WorkloadItem;
import com.resolvenow.entity.Complaint;
import com.resolvenow.entity.User;
import com.resolvenow.repository.ComplaintRepository;
import com.resolvenow.repository.UserRepository;

@Service
public class AnalyticsService {

    private static final int TREND_DAYS = 7;

    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;

    public AnalyticsService(
            ComplaintRepository complaintRepository,
            UserRepository userRepository) {
        this.complaintRepository = complaintRepository;
        this.userRepository = userRepository;
    }

    private double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    @Transactional(readOnly = true)
    public AnalyticsResponse buildAnalytics() {

        List<Complaint> all = complaintRepository.findAllWithUsers();
        LocalDateTime now = LocalDateTime.now();

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (String status : ComplaintRules.STATUSES) {
            byStatus.put(status, 0L);
        }

        Map<String, Long> byPriority = new LinkedHashMap<>();
        for (String priority : ComplaintRules.PRIORITIES) {
            byPriority.put(priority, 0L);
        }

        Map<String, Long> byCategory = new LinkedHashMap<>();
        for (String category : ComplaintRules.CATEGORIES) {
            byCategory.put(category, 0L);
        }

        long overdue = 0;
        long atRisk = 0;
        long unassigned = 0;
        long finished = 0;
        long finishedOnTime = 0;
        long totalResolutionMinutes = 0;
        long resolutionSamples = 0;

        Map<Long, long[]> workloadByAdmin = new LinkedHashMap<>();

        for (Complaint c : all) {
            byStatus.merge(c.getStatus(), 1L, Long::sum);
            byPriority.merge(c.getPriority(), 1L, Long::sum);
            byCategory.merge(c.getCategory(), 1L, Long::sum);

            boolean done = ComplaintRules.isDone(c.getStatus());
            String sla = SlaPolicy.status(
                    c.getStatus(), c.getCreatedAt(), c.getSlaDueAt(), c.getResolvedAt(), now);

            if (!done) {
                if (SlaPolicy.BREACHED.equals(sla)) {
                    overdue++;
                } else if (SlaPolicy.AT_RISK.equals(sla)) {
                    atRisk++;
                }

                if (c.getAssignedTo() == null) {
                    unassigned++;
                }
            } else {
                finished++;

                if (SlaPolicy.MET.equals(sla)) {
                    finishedOnTime++;
                }

                if (c.getResolvedAt() != null && c.getCreatedAt() != null) {
                    totalResolutionMinutes +=
                            java.time.Duration.between(c.getCreatedAt(), c.getResolvedAt())
                                    .toMinutes();
                    resolutionSamples++;
                }
            }

            User assignee = c.getAssignedTo();
            if (assignee != null) {
                long[] counts =
                        workloadByAdmin.computeIfAbsent(assignee.getId(), k -> new long[2]);
                counts[1]++;
                if (!done) {
                    counts[0]++;
                }
            }
        }

        long total = all.size();

        Double resolutionRate = total == 0 ? null : round1(finished * 100.0 / total);

        Double averageResolutionHours = resolutionSamples == 0
                ? null
                : round1(totalResolutionMinutes / 60.0 / resolutionSamples);

        Double slaCompliance = finished == 0
                ? null
                : round1(finishedOnTime * 100.0 / finished);

        // Created vs resolved for the last TREND_DAYS days (today included)
        LocalDate today = now.toLocalDate();
        List<TrendPoint> trend = new ArrayList<>();

        for (int i = TREND_DAYS - 1; i >= 0; i--) {
            LocalDate day = today.minusDays(i);

            long created = all.stream()
                    .filter(c -> c.getCreatedAt() != null
                            && c.getCreatedAt().toLocalDate().equals(day))
                    .count();

            long resolved = all.stream()
                    .filter(c -> c.getResolvedAt() != null
                            && c.getResolvedAt().toLocalDate().equals(day))
                    .count();

            trend.add(new TrendPoint(day.toString(), created, resolved));
        }

        // Workload for every admin, including those with nothing assigned
        List<WorkloadItem> workload = new ArrayList<>();
        for (User admin : userRepository.findByRoleOrderByNameAsc(ComplaintRules.ROLE_ADMIN)) {
            long[] counts = workloadByAdmin.getOrDefault(admin.getId(), new long[2]);
            workload.add(new WorkloadItem(admin.getId(), admin.getName(), counts[0], counts[1]));
        }

        return new AnalyticsResponse(
                total,
                byStatus.getOrDefault(ComplaintRules.OPEN, 0L),
                byStatus.getOrDefault(ComplaintRules.IN_PROGRESS, 0L),
                byStatus.getOrDefault(ComplaintRules.RESOLVED, 0L),
                byStatus.getOrDefault(ComplaintRules.CLOSED, 0L),
                overdue,
                atRisk,
                unassigned,
                resolutionRate,
                averageResolutionHours,
                slaCompliance,
                byStatus,
                byPriority,
                byCategory,
                trend,
                workload);
    }
}
