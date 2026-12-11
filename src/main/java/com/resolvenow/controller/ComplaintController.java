package com.resolvenow.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.resolvenow.dto.AssignRequest;
import com.resolvenow.dto.CommentRequest;
import com.resolvenow.dto.CommentResponse;
import com.resolvenow.dto.ComplaintFilter;
import com.resolvenow.dto.ComplaintRequest;
import com.resolvenow.dto.ComplaintResponse;
import com.resolvenow.dto.HistoryResponse;
import com.resolvenow.dto.PriorityRequest;
import com.resolvenow.dto.StatusRequest;
import com.resolvenow.service.ComplaintService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {

    private final ComplaintService complaintService;

    public ComplaintController(ComplaintService complaintService) {
        this.complaintService = complaintService;
    }

    // Create complaint
    @PostMapping
    public ResponseEntity<ComplaintResponse> createComplaint(
            @Valid @RequestBody ComplaintRequest request,
            Authentication authentication) {

        ComplaintResponse created =
                complaintService.createComplaint(request, authentication.getName());

        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // List complaints (admin: all, employee: own) with optional filters
    @GetMapping
    public ResponseEntity<List<ComplaintResponse>> getAllComplaints(
            @RequestParam(name = "q", required = false) String q,
            @RequestParam(name = "status", required = false) String status,
            @RequestParam(name = "priority", required = false) String priority,
            @RequestParam(name = "category", required = false) String category,
            @RequestParam(name = "assignee", required = false) String assignee,
            @RequestParam(name = "overdue", required = false) Boolean overdue,
            @RequestParam(name = "from", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "to", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(name = "sort", required = false) String sort,
            Authentication authentication) {

        ComplaintFilter filter = new ComplaintFilter(
                q, status, priority, category, assignee, overdue, from, to, sort);

        return ResponseEntity.ok(
                complaintService.listComplaints(filter, authentication.getName()));
    }

    // Get complaint by ID
    @GetMapping("/{id}")
    public ResponseEntity<ComplaintResponse> getComplaintById(
            @PathVariable("id") Long id,
            Authentication authentication) {

        return ResponseEntity.ok(
                complaintService.getComplaint(id, authentication.getName()));
    }

    // Update complaint details (admins may also send status and priority)
    @PutMapping("/{id}")
    public ResponseEntity<ComplaintResponse> updateComplaint(
            @PathVariable("id") Long id,
            @Valid @RequestBody ComplaintRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                complaintService.updateComplaint(id, request, authentication.getName()));
    }

    // Change status (admin: any; employee: reopen/close a resolved complaint)
    @PutMapping("/{id}/status")
    public ResponseEntity<ComplaintResponse> changeStatus(
            @PathVariable("id") Long id,
            @Valid @RequestBody StatusRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                complaintService.changeStatus(id, request, authentication.getName()));
    }

    // Change priority (admin only)
    @PutMapping("/{id}/priority")
    public ResponseEntity<ComplaintResponse> changePriority(
            @PathVariable("id") Long id,
            @Valid @RequestBody PriorityRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                complaintService.changePriority(id, request, authentication.getName()));
    }

    // Assign or unassign (admin only)
    @PutMapping("/{id}/assignee")
    public ResponseEntity<ComplaintResponse> assign(
            @PathVariable("id") Long id,
            @RequestBody AssignRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                complaintService.assign(id, request, authentication.getName()));
    }

    // Delete complaint
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteComplaint(
            @PathVariable("id") Long id,
            Authentication authentication) {

        complaintService.deleteComplaint(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }

    // Comments
    @GetMapping("/{id}/comments")
    public ResponseEntity<List<CommentResponse>> getComments(
            @PathVariable("id") Long id,
            Authentication authentication) {

        return ResponseEntity.ok(
                complaintService.getComments(id, authentication.getName()));
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<CommentResponse> addComment(
            @PathVariable("id") Long id,
            @Valid @RequestBody CommentRequest request,
            Authentication authentication) {

        CommentResponse created =
                complaintService.addComment(id, request, authentication.getName());

        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // History timeline
    @GetMapping("/{id}/history")
    public ResponseEntity<List<HistoryResponse>> getHistory(
            @PathVariable("id") Long id,
            Authentication authentication) {

        return ResponseEntity.ok(
                complaintService.getHistory(id, authentication.getName()));
    }
}
