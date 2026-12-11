package com.resolvenow.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.resolvenow.dto.AnalyticsResponse;
import com.resolvenow.dto.UserSummary;
import com.resolvenow.repository.UserRepository;
import com.resolvenow.service.AnalyticsService;
import com.resolvenow.service.ComplaintMapper;
import com.resolvenow.service.ComplaintRules;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AnalyticsService analyticsService;
    private final UserRepository userRepository;

    public AdminController(
            AnalyticsService analyticsService,
            UserRepository userRepository) {
        this.analyticsService = analyticsService;
        this.userRepository = userRepository;
    }

    @GetMapping("/analytics")
    public ResponseEntity<AnalyticsResponse> analytics() {
        return ResponseEntity.ok(analyticsService.buildAnalytics());
    }

    // Admin staff who can be assigned to complaints
    @GetMapping("/staff")
    public ResponseEntity<List<UserSummary>> staff() {
        List<UserSummary> staff = userRepository
                .findByRoleOrderByNameAsc(ComplaintRules.ROLE_ADMIN)
                .stream()
                .map(ComplaintMapper::summary)
                .toList();

        return ResponseEntity.ok(staff);
    }
}
