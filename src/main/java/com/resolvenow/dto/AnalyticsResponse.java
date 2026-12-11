package com.resolvenow.dto;

import java.util.List;
import java.util.Map;

public record AnalyticsResponse(
        long total,
        long open,
        long inProgress,
        long resolved,
        long closed,
        long overdue,
        long atRisk,
        long unassigned,
        Double resolutionRate,
        Double averageResolutionHours,
        Double slaCompliance,
        Map<String, Long> byStatus,
        Map<String, Long> byPriority,
        Map<String, Long> byCategory,
        List<TrendPoint> trend,
        List<WorkloadItem> workload) {

    public record TrendPoint(String date, long created, long resolved) {
    }

    public record WorkloadItem(Long id, String name, long active, long total) {
    }
}
