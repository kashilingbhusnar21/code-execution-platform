package com.codeplatform.code_executor.admin.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

public final class AdminDTOs {

    private AdminDTOs() {}

    public record OverviewDTO(
            long totalUsers,
            long newUsers7d,
            long activeUsers24h,
            long activeUsers7d,
            long totalSubmissions,
            long submissionsToday,
            long acceptedCount,
            long pendingOrRunningCount,
            long errorOrTleCount,
            double acceptanceRate,
            long totalProblems,
            long totalCompanies,
            long totalPatterns,
            Map<String, Long> languageBreakdown,
            Map<String, Long> statusBreakdown
    ) {}

    public record UserRowDTO(
            Long id,
            String username,
            String email,
            String role,
            int streakCount,
            LocalDate lastSubmissionDate,
            LocalDateTime createdAt,
            long totalSubmissions,
            long solvedCount,
            double accuracyPercent
    ) {}

    public record SubmissionRowDTO(
            Long id,
            Long userId,
            String username,
            Long problemId,
            String problemTitle,
            String language,
            String status,
            Integer passedCount,
            Integer totalCount,
            Long executionTime,
            LocalDateTime createdAt
    ) {}

    public record ProblemHealthRowDTO(
            Long problemId,
            String title,
            String difficulty,
            long attempts,
            long uniqueSolvers,
            double solveRatePercent,
            long avgExecutionTimeMs,
            String topFailureStatus
    ) {}
}
