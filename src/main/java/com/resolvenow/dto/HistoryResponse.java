package com.resolvenow.dto;

import java.time.LocalDateTime;

public record HistoryResponse(
        Long id,
        String action,
        String details,
        LocalDateTime createdAt,
        String actorName) {
}
