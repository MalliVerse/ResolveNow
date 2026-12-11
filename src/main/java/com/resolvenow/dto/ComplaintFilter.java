package com.resolvenow.dto;

import java.time.LocalDate;

/** Query parameters accepted by GET /api/complaints. All fields optional. */
public record ComplaintFilter(
        String q,
        String status,
        String priority,
        String category,
        String assignee,
        Boolean overdue,
        LocalDate from,
        LocalDate to,
        String sort) {
}
