package com.resolvenow.dto;

import java.time.LocalDateTime;

public record ComplaintResponse(
        Long id,
        String title,
        String description,
        String category,
        String status,
        String priority,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        LocalDateTime resolvedAt,
        LocalDateTime slaDueAt,
        String slaStatus,
        Long slaMinutesRemaining,
        UserSummary createdBy,
        UserSummary assignedTo) {
}
