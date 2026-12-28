package com.codeplatform.code_executor.leaderboard.service;

import com.codeplatform.code_executor.entity.Problem;
import com.codeplatform.code_executor.entity.Problem.Difficulty;
import com.codeplatform.code_executor.entity.Submission;
import com.codeplatform.code_executor.entity.SubmissionStatus;
import com.codeplatform.code_executor.entity.User;
import com.codeplatform.code_executor.leaderboard.dto.LeaderboardResponseDTO;
import com.codeplatform.code_executor.leaderboard.dto.LeaderboardResponseDTO.LeaderboardEntryDTO;
import com.codeplatform.code_executor.leaderboard.entity.ProblemSolved;
import com.codeplatform.code_executor.leaderboard.repository.ProblemSolvedRepository;
import com.codeplatform.code_executor.repository.ProblemRepository;
import com.codeplatform.code_executor.repository.SubmissionRepository;
import com.codeplatform.code_executor.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class LeaderboardService {

    private static final Logger logger = LoggerFactory.getLogger(LeaderboardService.class);

    public static final int EASY_POINTS = 10;
    public static final int MEDIUM_POINTS = 25;
    public static final int HARD_POINTS = 50;
    public static final int FIRST_ATTEMPT_BONUS = 5;
    private static final int MAX_ENTRIES = 100;

    @Autowired
    private ProblemSolvedRepository problemSolvedRepository;

    @Autowired
    private ProblemRepository problemRepository;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private UserRepository userRepository;

    public static int basePointsFor(Difficulty difficulty) {
        if (difficulty == null) return 0;
        return switch (difficulty) {
            case EASY -> EASY_POINTS;
            case MEDIUM -> MEDIUM_POINTS;
            case HARD -> HARD_POINTS;
        };
    }

    public void recordAcceptedSolve(Long userId, Long problemId, Long submissionId, LocalDateTime solvedAt) {
        if (userId == null || problemId == null) {
            return;
        }
        if (problemSolvedRepository.existsByUserIdAndProblemId(userId, problemId)) {
            return;
        }
        Problem problem = problemRepository.findById(problemId).orElse(null);
        if (problem == null) {
            logger.warn("Skipping points award; problem not found: id={}", problemId);
            return;
        }

        // Only count real graded Submit attempts (totalCount != null) submitted BEFORE this accepted submission.
        // Run Code calls (totalCount == null) and later re-submissions must never revoke the 1st-try bonus.
        boolean firstAttempt = submissionId != null
                && submissionRepository.countByUserIdAndProblemIdAndTotalCountIsNotNullAndIdLessThan(
                        userId, problemId, submissionId) == 0;
        int points = basePointsFor(problem.getDifficulty()) + (firstAttempt ? FIRST_ATTEMPT_BONUS : 0);

        ProblemSolved solved = new ProblemSolved();
        solved.setUserId(userId);
        solved.setProblemId(problemId);
        solved.setDifficulty(problem.getDifficulty());
        solved.setPointsAwarded(points);
        solved.setFirstAttempt(firstAttempt);
        solved.setSolvedAt(solvedAt != null ? solvedAt : LocalDateTime.now());

        try {
            problemSolvedRepository.save(solved);
            logger.info("Awarded {} pts (firstAttempt={}) to userId={} for problemId={}",
                    points, firstAttempt, userId, problemId);
        } catch (DataIntegrityViolationException ignored) {
            logger.info("Duplicate solve prevented for userId={}, problemId={}", userId, problemId);
        }
    }

    @Transactional
    public void backfillFromAcceptedSubmissions() {
        List<Submission> accepted = submissionRepository
                .findByProblemIdIsNotNullAndStatusOrderByCreatedAtAsc(SubmissionStatus.ACCEPTED);
        int inserted = 0;
        int fixed = 0;
        Set<String> seenPairs = new HashSet<>();
        for (Submission sub : accepted) {
            if (sub.getUserId() == null || sub.getProblemId() == null) continue;
            String key = sub.getUserId() + ":" + sub.getProblemId();
            if (!seenPairs.add(key)) continue;

            Optional<ProblemSolved> existingOpt =
                    problemSolvedRepository.findByUserIdAndProblemId(sub.getUserId(), sub.getProblemId());
            if (existingOpt.isPresent()) {
                ProblemSolved existing = existingOpt.get();
                if (!Boolean.TRUE.equals(existing.getFirstAttempt()) && sub.getId() != null) {
                    boolean reallyFirst = submissionRepository
                            .countByUserIdAndProblemIdAndTotalCountIsNotNullAndIdLessThan(
                                    sub.getUserId(), sub.getProblemId(), sub.getId()) == 0;
                    if (reallyFirst) {
                        existing.setFirstAttempt(true);
                        existing.setPointsAwarded(basePointsFor(existing.getDifficulty()) + FIRST_ATTEMPT_BONUS);
                        problemSolvedRepository.save(existing);
                        fixed++;
                    }
                }
                continue;
            }
            recordAcceptedSolve(sub.getUserId(), sub.getProblemId(), sub.getId(), sub.getCreatedAt());
            inserted++;
        }
        if (inserted > 0 || fixed > 0) {
            logger.info("Leaderboard backfill complete: added {} historical solved records, fixed {} first-attempt bonuses.",
                    inserted, fixed);
        }
    }

    @Transactional(readOnly = true)
    public LeaderboardResponseDTO getLeaderboard(String period, Long currentUserId) {
        boolean isMonthly = !"all".equalsIgnoreCase(period);
        String normalizedPeriod = isMonthly ? "monthly" : "all";

        List<ProblemSolved> records;
        String periodLabel;
        if (isMonthly) {
            LocalDate firstOfMonth = LocalDate.now().withDayOfMonth(1);
            LocalDateTime start = firstOfMonth.atStartOfDay();
            LocalDateTime end = firstOfMonth.plusMonths(1).atStartOfDay();
            records = problemSolvedRepository.findBySolvedAtGreaterThanEqualAndSolvedAtLessThan(start, end);
            String monthName = firstOfMonth.getMonth().getDisplayName(TextStyle.FULL, Locale.ENGLISH);
            periodLabel = monthName + " " + firstOfMonth.getYear();
        } else {
            records = problemSolvedRepository.findAll();
            periodLabel = "All Time";
        }

        return buildRanking(normalizedPeriod, periodLabel, records, currentUserId);
    }

    LeaderboardResponseDTO buildRanking(String period, String periodLabel, List<ProblemSolved> records, Long currentUserId) {
        Map<Long, User> usersById = new HashMap<>();
        Map<Long, UserScore> scoresByUser = new HashMap<>();

        // Include every registered user so zero-point members still appear with a real rank.
        for (User u : userRepository.findAll()) {
            if (u.getId() == null) continue;
            usersById.put(u.getId(), u);
            scoresByUser.computeIfAbsent(u.getId(), UserScore::new);
        }

        for (ProblemSolved ps : records) {
            if (ps.getUserId() == null) continue;
            UserScore s = scoresByUser.computeIfAbsent(ps.getUserId(), UserScore::new);
            s.points += ps.getPointsAwarded() != null ? ps.getPointsAwarded() : 0;
            s.solvedCount++;
            if (ps.getDifficulty() == Difficulty.EASY) s.easySolved++;
            else if (ps.getDifficulty() == Difficulty.MEDIUM) s.mediumSolved++;
            else if (ps.getDifficulty() == Difficulty.HARD) s.hardSolved++;
            if (Boolean.TRUE.equals(ps.getFirstAttempt())) s.firstAttemptCount++;
            if (ps.getSolvedAt() != null && (s.lastSolveAt == null || ps.getSolvedAt().isAfter(s.lastSolveAt))) {
                s.lastSolveAt = ps.getSolvedAt();
            }
        }

        List<UserScore> sorted = new ArrayList<>(scoresByUser.values());
        sorted.sort(Comparator
                .comparingInt((UserScore s) -> s.points).reversed()
                .thenComparing(Comparator.comparingInt((UserScore s) -> s.hardSolved).reversed())
                .thenComparing(Comparator.comparingInt((UserScore s) -> s.mediumSolved).reversed())
                .thenComparing(s -> s.lastSolveAt, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparingLong(s -> s.userId));

        Set<Long> missingUserIds = sorted.stream()
                .map(s -> s.userId)
                .filter(id -> !usersById.containsKey(id))
                .collect(Collectors.toSet());
        if (currentUserId != null && !usersById.containsKey(currentUserId)) {
            missingUserIds.add(currentUserId);
        }
        if (!missingUserIds.isEmpty()) {
            userRepository.findAllById(missingUserIds).forEach(u -> usersById.put(u.getId(), u));
        }

        List<LeaderboardEntryDTO> topEntries = new ArrayList<>();
        LeaderboardEntryDTO myEntry = null;

        for (int i = 0; i < sorted.size(); i++) {
            UserScore s = sorted.get(i);
            User u = usersById.get(s.userId);
            String username = u != null && u.getUsername() != null ? u.getUsername() : "Student";
            int streak = u != null && u.getStreakCount() != null ? u.getStreakCount() : 0;
            boolean isMe = currentUserId != null && currentUserId.equals(s.userId);

            LeaderboardEntryDTO dto = new LeaderboardEntryDTO(
                    i + 1,
                    s.userId,
                    username,
                    s.points,
                    s.solvedCount,
                    s.easySolved,
                    s.mediumSolved,
                    s.hardSolved,
                    s.firstAttemptCount,
                    streak,
                    isMe
            );
            if (i < MAX_ENTRIES) {
                topEntries.add(dto);
            }
            if (isMe) {
                myEntry = dto;
            }
        }

        if (currentUserId != null && myEntry == null) {
            User me = usersById.get(currentUserId);
            if (me != null) {
                myEntry = new LeaderboardEntryDTO(
                        0,
                        me.getId(),
                        me.getUsername() != null ? me.getUsername() : "Student",
                        0, 0, 0, 0, 0, 0,
                        me.getStreakCount() != null ? me.getStreakCount() : 0,
                        true
                );
            }
        }

        return new LeaderboardResponseDTO(period, periodLabel, sorted.size(), myEntry, topEntries);
    }

    private static class UserScore {
        final Long userId;
        int points;
        int solvedCount;
        int easySolved;
        int mediumSolved;
        int hardSolved;
        int firstAttemptCount;
        LocalDateTime lastSolveAt;

        UserScore(Long userId) {
            this.userId = userId;
        }
    }
}
