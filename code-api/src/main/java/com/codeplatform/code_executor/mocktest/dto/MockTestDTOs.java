package com.codeplatform.code_executor.mocktest.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class MockTestDTOs {

    public record MockTestSummaryDTO(
            Long id,
            String slug,
            String title,
            String subtitle,
            String companySlug,
            String category,
            int durationMinutes,
            int mcqCount,
            int codingCount,
            int mcqPoints,
            int codingPoints,
            int maxScore,
            long participantCount,
            Integer userBestScore,
            int userCompletedAttempts,
            Long activeAttemptId,
            LocalDateTime activeAttemptExpiresAt,
            Long latestScorecardAttemptId
    ) {}

    /**
     * Intentionally omits correctIndex and explanation so answers never leak while IN_PROGRESS.
     */
    public record McqPromptDTO(
            String code,
            String subject,
            String difficulty,
            String question,
            List<String> options
    ) {}

    public record CodingProblemPromptDTO(
            Long problemId,
            String title,
            String difficulty,
            int points,
            int bestPassedCount,
            int totalCount,
            String bestStatus,
            int attempts,
            int earnedPoints
    ) {}

    public record AttemptStateDTO(
            Long attemptId,
            String testSlug,
            String testTitle,
            String category,
            String status,
            LocalDateTime startedAt,
            LocalDateTime expiresAt,
            LocalDateTime serverTime,
            int durationMinutes,
            int mcqPoints,
            int codingPoints,
            int maxScore,
            int tabSwitches,
            boolean countsForLeaderboard,
            List<McqPromptDTO> mcqs,
            Map<String, Integer> answers,
            List<CodingProblemPromptDTO> codingProblems
    ) {}

    public record SaveProgressRequest(
            Map<String, Integer> answers,
            Integer tabSwitches
    ) {}

    public record SaveProgressResponse(
            boolean saved,
            boolean expired,
            String status,
            int tabSwitches,
            LocalDateTime serverTime
    ) {}

    public record SubmitAttemptRequest(
            Map<String, Integer> answers,
            Integer tabSwitches
    ) {}

    public record SubjectAccuracyDTO(
            String subject,
            int total,
            int answered,
            int correct,
            double accuracyPercent
    ) {}

    public record McqReviewDTO(
            String code,
            String subject,
            String difficulty,
            String question,
            List<String> options,
            Integer selectedIndex,
            int correctIndex,
            boolean correct,
            String explanation
    ) {}

    public record CodingResultDTO(
            Long problemId,
            String title,
            String difficulty,
            int maxPoints,
            int earnedPoints,
            int bestPassedCount,
            int totalCount,
            String bestStatus,
            int attempts
    ) {}

    public record MockLeaderboardEntryDTO(
            int rank,
            Long userId,
            String username,
            int totalScore,
            int maxScore,
            int mcqScore,
            int codingScore,
            long timeTakenSeconds,
            String status,
            boolean isCurrentUser
    ) {}

    public record MockLeaderboardResponseDTO(
            String testSlug,
            String testTitle,
            int maxScore,
            long totalParticipants,
            MockLeaderboardEntryDTO currentUserEntry,
            List<MockLeaderboardEntryDTO> entries
    ) {}

    public record ScorecardDTO(
            Long attemptId,
            String testSlug,
            String testTitle,
            String companySlug,
            String status,
            LocalDateTime startedAt,
            LocalDateTime submittedAt,
            LocalDateTime expiresAt,
            long timeTakenSeconds,
            int mcqScore,
            int maxMcqScore,
            int codingScore,
            int maxCodingScore,
            int totalScore,
            int maxScore,
            int mcqCorrect,
            int mcqTotal,
            int mcqAnswered,
            int tabSwitches,
            boolean countsForLeaderboard,
            Integer rank,
            long totalParticipants,
            List<SubjectAccuracyDTO> subjectBreakdown,
            List<CodingResultDTO> codingResults,
            List<McqReviewDTO> mcqReview
    ) {}
}
