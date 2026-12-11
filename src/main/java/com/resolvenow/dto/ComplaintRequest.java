package com.resolvenow.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Body for creating or editing a complaint. Priority and status are optional
 * and only honoured for admins.
 */
public record ComplaintRequest(

        @NotBlank(message = "Complaint title is required")
        @Size(max = 150, message = "Title must be at most 150 characters")
        String title,

        @NotBlank(message = "Complaint description is required")
        @Size(max = 2000, message = "Description must be at most 2000 characters")
        String description,

        @NotBlank(message = "Complaint category is required")
        String category,

        String priority,

        String status) {
}
