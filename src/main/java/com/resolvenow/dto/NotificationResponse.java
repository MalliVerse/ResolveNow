package com.resolvenow.dto;

import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        String message,
        Long complaintId,
        boolean read,
        LocalDateTime createdAt) {
}
