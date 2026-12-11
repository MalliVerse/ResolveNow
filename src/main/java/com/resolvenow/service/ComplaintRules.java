package com.resolvenow.service;

import java.util.List;
import java.util.Locale;
import java.util.Set;

import com.resolvenow.exception.ApiException;

/**
 * Central place for allowed complaint values and small helpers.
 * Contains no Spring or JPA dependencies so it is easy to unit test.
 */
public final class ComplaintRules {

    public static final String ROLE_ADMIN = "ADMIN";
    public static final String ROLE_EMPLOYEE = "EMPLOYEE";

    public static final String OPEN = "OPEN";
    public static final String IN_PROGRESS = "IN_PROGRESS";
    public static final String RESOLVED = "RESOLVED";
    public static final String CLOSED = "CLOSED";

    public static final List<String> STATUSES =
            List.of(OPEN, IN_PROGRESS, RESOLVED, CLOSED);

    public static final List<String> PRIORITIES =
            List.of("LOW", "MEDIUM", "HIGH", "CRITICAL");

    public static final List<String> CATEGORIES =
            List.of("IT", "HR", "Facilities", "Finance", "Security", "Other");

    // Statuses in which a complaint no longer needs work.
    public static final Set<String> DONE_STATUSES = Set.of(RESOLVED, CLOSED);

    private ComplaintRules() {
    }

    public static boolean isDone(String status) {
        return status != null && DONE_STATUSES.contains(status);
    }

    public static String normalizeStatus(String value) {
        String upper = value == null ? "" : value.trim().toUpperCase(Locale.ROOT);

        if (!STATUSES.contains(upper)) {
            throw ApiException.badRequest(
                    "Invalid status. Allowed values: " + String.join(", ", STATUSES));
        }

        return upper;
    }

    public static String normalizePriority(String value) {
        String upper = value == null ? "" : value.trim().toUpperCase(Locale.ROOT);

        if (!PRIORITIES.contains(upper)) {
            throw ApiException.badRequest(
                    "Invalid priority. Allowed values: " + String.join(", ", PRIORITIES));
        }

        return upper;
    }

    public static String normalizeCategory(String value) {
        String trimmed = value == null ? "" : value.trim();

        for (String category : CATEGORIES) {
            if (category.equalsIgnoreCase(trimmed)) {
                return category;
            }
        }

        throw ApiException.badRequest(
                "Invalid category. Allowed values: " + String.join(", ", CATEGORIES));
    }

    // "IN_PROGRESS" -> "In progress"
    public static String label(String value) {
        if (value == null || value.isEmpty()) {
            return "";
        }

        String lower = value.replace('_', ' ').toLowerCase(Locale.ROOT);
        return Character.toUpperCase(lower.charAt(0)) + lower.substring(1);
    }

    public static String shorten(String text, int max) {
        if (text == null) {
            return "";
        }

        return text.length() <= max ? text : text.substring(0, max - 1) + "…";
    }
}
