package com.codeplatform.code_executor.mocktest.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "mock_attempts", indexes = {
    @Index(name = "idx_mock_attempt_test_user", columnList = "mock_test_id, user_id"),
    @Index(name = "idx_mock_attempt_leaderboard", columnList = "mock_test_id, counts_for_leaderboard, status")
})
@Getter
@Setter
public class MockAttempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "mock_test_id", nullable = false)
    private Long mockTestId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "started_at", nullable = false, updatable = false)
    private LocalDateTime startedAt;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    @Column(name = "submitted_at")
    private LocalDateTime submittedAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private AttemptStatus status = AttemptStatus.IN_PROGRESS;

    @Column(name = "answers_json", columnDefinition = "TEXT")
    private String answersJson;

    @Column(name = "coding_results_json", columnDefinition = "TEXT")
    private String codingResultsJson;

    @Column(name = "mcq_score", nullable = false)
    private Integer mcqScore = 0;

    @Column(name = "coding_score", nullable = false)
    private Integer codingScore = 0;

    @Column(name = "total_score", nullable = false)
    private Integer totalScore = 0;

    @Column(name = "max_score", nullable = false)
    private Integer maxScore = 0;

    @Column(name = "tab_switches", nullable = false)
    private Integer tabSwitches = 0;

    @Column(name = "counts_for_leaderboard", nullable = false)
    private boolean countsForLeaderboard = false;

    public enum AttemptStatus {
        IN_PROGRESS,
        SUBMITTED,
        EXPIRED
    }
}
