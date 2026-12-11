package com.resolvenow.service;

import java.time.LocalDateTime;

import com.resolvenow.dto.CommentResponse;
import com.resolvenow.dto.ComplaintResponse;
import com.resolvenow.dto.HistoryResponse;
import com.resolvenow.dto.UserSummary;
import com.resolvenow.entity.Complaint;
import com.resolvenow.entity.ComplaintComment;
import com.resolvenow.entity.ComplaintHistory;
import com.resolvenow.entity.User;

/** Converts entities to API response objects. Call inside a transaction. */
public final class ComplaintMapper {

    private ComplaintMapper() {
    }

    public static UserSummary summary(User user) {
        if (user == null) {
            return null;
        }

        return new UserSummary(user.getId(), user.getName(), user.getEmail());
    }

    public static ComplaintResponse toResponse(Complaint c, LocalDateTime now) {
        return new ComplaintResponse(
                c.getId(),
                c.getTitle(),
                c.getDescription(),
                c.getCategory(),
                c.getStatus(),
                c.getPriority(),
                c.getCreatedAt(),
                c.getUpdatedAt(),
                c.getResolvedAt(),
                c.getSlaDueAt(),
                SlaPolicy.status(
                        c.getStatus(),
                        c.getCreatedAt(),
                        c.getSlaDueAt(),
                        c.getResolvedAt(),
                        now),
                SlaPolicy.minutesRemaining(c.getStatus(), c.getSlaDueAt(), now),
                summary(c.getUser()),
                summary(c.getAssignedTo()));
    }

    public static CommentResponse toResponse(ComplaintComment comment) {
        User author = comment.getAuthor();

        return new CommentResponse(
                comment.getId(),
                comment.getMessage(),
                comment.isInternalNote(),
                comment.getCreatedAt(),
                author.getId(),
                author.getName(),
                author.getRole());
    }

    public static HistoryResponse toResponse(ComplaintHistory history) {
        User actor = history.getActor();

        return new HistoryResponse(
                history.getId(),
                history.getAction(),
                history.getDetails(),
                history.getCreatedAt(),
                actor == null ? "System" : actor.getName());
    }
}
