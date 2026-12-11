package com.resolvenow.dto;

import java.time.LocalDateTime;

public record CommentResponse(
        Long id,
        String message,
        boolean internal,
        LocalDateTime createdAt,
        Long authorId,
        String authorName,
        String authorRole) {
}
