package com.resolvenow.service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Locale;

/**
 * Service level agreement rules. The target resolution time is counted from
 * the moment a complaint was created and depends on its priority:
 *
 *   CRITICAL = 4 hours, HIGH = 24 hours, MEDIUM = 72 hours, LOW = 120 hours.
 *
 * Contains no Spring or JPA dependencies so it is easy to unit test.
 */
public final class SlaPolicy {

    public static final String ON_TRACK = "ON_TRACK";
    public static final String AT_RISK = "AT_RISK";
    public static final String BREACHED = "BREACHED";
    public static final String MET = "MET";

    private SlaPolicy() {
    }

    public static long hoursFor(String priority) {
        if (priority == null) {
            return 72;
        }

        return switch (priority.toUpperCase(Locale.ROOT)) {
            case "CRITICAL" -> 4;
            case "HIGH" -> 24;
            case "LOW" -> 120;
            default -> 72;
        };
    }

    public static LocalDateTime dueAt(LocalDateTime createdAt, String priority) {
        return createdAt.plusHours(hoursFor(priority));
    }

    /**
     * ON_TRACK  - open and more than 25% of the window remains
     * AT_RISK   - open and less than 25% of the window remains
     * BREACHED  - open and past due, or finished after the due time
     * MET       - finished on or before the due time
     */
    public static String status(
            String complaintStatus,
            LocalDateTime createdAt,
            LocalDateTime dueAt,
            LocalDateTime resolvedAt,
            LocalDateTime now) {

        if (dueAt == null) {
            return ON_TRACK;
        }

        if (ComplaintRules.isDone(complaintStatus)) {
            LocalDateTime finishedAt = resolvedAt != null ? resolvedAt : now;
            return finishedAt.isAfter(dueAt) ? BREACHED : MET;
        }

        if (now.isAfter(dueAt)) {
            return BREACHED;
        }

        if (createdAt != null) {
            long totalMinutes = Duration.between(createdAt, dueAt).toMinutes();
            long leftMinutes = Duration.between(now, dueAt).toMinutes();

            if (totalMinutes > 0 && leftMinutes * 4 < totalMinutes) {
                return AT_RISK;
            }
        }

        return ON_TRACK;
    }

    /**
     * Minutes left until the due time (negative when overdue).
     * Null when the complaint is finished or has no due time.
     */
    public static Long minutesRemaining(
            String complaintStatus,
            LocalDateTime dueAt,
            LocalDateTime now) {

        if (dueAt == null || ComplaintRules.isDone(complaintStatus)) {
            return null;
        }

        return Duration.between(now, dueAt).toMinutes();
    }
}
