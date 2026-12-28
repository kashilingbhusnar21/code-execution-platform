package com.codeplatform.code_executor.leaderboard;

import com.codeplatform.code_executor.entity.Problem;
import com.codeplatform.code_executor.entity.Problem.Difficulty;
import com.codeplatform.code_executor.entity.Submission;
import com.codeplatform.code_executor.entity.SubmissionStatus;
import com.codeplatform.code_executor.entity.User;
import com.codeplatform.code_executor.leaderboard.dto.LeaderboardResponseDTO;
import com.codeplatform.code_executor.leaderboard.entity.ProblemSolved;
import com.codeplatform.code_executor.leaderboard.repository.ProblemSolvedRepository;
import com.codeplatform.code_executor.leaderboard.service.LeaderboardService;
import com.codeplatform.code_executor.repository.ProblemRepository;
import com.codeplatform.code_executor.repository.SubmissionRepository;
import com.codeplatform.code_executor.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LeaderboardServiceTest {

    @Mock
    private ProblemSolvedRepository problemSolvedRepository;
    @Mock
    private ProblemRepository problemRepository;
    @Mock
    private SubmissionRepository submissionRepository;
    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private LeaderboardService leaderboardService;

    @Test
    void awardsCorrectPointsAndFirstAttemptBonusOnce() {
        assertEquals(10, LeaderboardService.basePointsFor(Difficulty.EASY));
        assertEquals(25, LeaderboardService.basePointsFor(Difficulty.MEDIUM));
        assertEquals(50, LeaderboardService.basePointsFor(Difficulty.HARD));

        Problem hard = new Problem();
        hard.setId(10L);
        hard.setDifficulty(Difficulty.HARD);

        when(problemSolvedRepository.existsByUserIdAndProblemId(1L, 10L)).thenReturn(false);
        when(problemRepository.findById(10L)).thenReturn(Optional.of(hard));
        when(submissionRepository.countByUserIdAndProblemIdAndTotalCountIsNotNullAndIdLessThan(1L, 10L, 99L)).thenReturn(0L);

        leaderboardService.recordAcceptedSolve(1L, 10L, 99L, LocalDateTime.of(2026, 12, 10, 12, 0));

        ArgumentCaptor<ProblemSolved> captor = ArgumentCaptor.forClass(ProblemSolved.class);
        verify(problemSolvedRepository).save(captor.capture());
        assertEquals(55, captor.getValue().getPointsAwarded());
        assertTrue(captor.getValue().getFirstAttempt());
    }

    @Test
    void skipsPointsWhenProblemAlreadySolved() {
        when(problemSolvedRepository.existsByUserIdAndProblemId(1L, 10L)).thenReturn(true);

        leaderboardService.recordAcceptedSolve(1L, 10L, 101L, LocalDateTime.now());

        verify(problemSolvedRepository, never()).save(any());
        verifyNoInteractions(problemRepository);
    }

    @Test
    void breaksTiesByHardThenMediumThenEarliestSolveTime() {
        User u1 = new User(); u1.setId(1L); u1.setUsername("alice"); u1.setStreakCount(4);
        User u2 = new User(); u2.setId(2L); u2.setUsername("bob"); u2.setStreakCount(2);
        User u3 = new User(); u3.setId(3L); u3.setUsername("cara"); u3.setStreakCount(5);
        when(userRepository.findAll()).thenReturn(List.of(u1, u2, u3));

        // u1: 1 HARD (50) at 12:00
        // u2: 2 MEDIUM (25+25=50) at 10:00 -> loses to u1 on hardSolved
        // u3: 1 HARD (50) at 11:00 -> beats u1 on earliest lastSolveAt
        ProblemSolved s1 = solved(1L, 1L, Difficulty.HARD, 50, false, LocalDateTime.of(2026, 12, 5, 12, 0));
        ProblemSolved s2a = solved(2L, 2L, Difficulty.MEDIUM, 25, false, LocalDateTime.of(2026, 12, 5, 9, 0));
        ProblemSolved s2b = solved(2L, 3L, Difficulty.MEDIUM, 25, false, LocalDateTime.of(2026, 12, 5, 10, 0));
        ProblemSolved s3 = solved(3L, 1L, Difficulty.HARD, 50, false, LocalDateTime.of(2026, 12, 5, 11, 0));

        when(problemSolvedRepository.findAll()).thenReturn(List.of(s1, s2a, s2b, s3));

        LeaderboardResponseDTO res = leaderboardService.getLeaderboard("all", 2L);
        assertEquals(3, res.getTotalRankedUsers());
        assertEquals("cara", res.getEntries().get(0).getUsername());
        assertEquals("alice", res.getEntries().get(1).getUsername());
        assertEquals("bob", res.getEntries().get(2).getUsername());
        assertEquals(3, res.getMyEntry().getRank());
        assertTrue(res.getMyEntry().isMe());
    }

    @Test
    void includesZeroPointUsersRankedAfterActiveSolvers() {
        User u1 = new User(); u1.setId(1L); u1.setUsername("active"); u1.setStreakCount(1);
        User u2 = new User(); u2.setId(2L); u2.setUsername("newcomer"); u2.setStreakCount(0);
        when(userRepository.findAll()).thenReturn(List.of(u1, u2));
        when(problemSolvedRepository.findAll()).thenReturn(List.of(
                solved(1L, 10L, Difficulty.HARD, 55, true, LocalDateTime.of(2026, 12, 20, 10, 0))
        ));

        LeaderboardResponseDTO res = leaderboardService.getLeaderboard("all", 2L);
        assertEquals(2, res.getTotalRankedUsers());
        assertEquals(2, res.getEntries().size());
        assertEquals(1, res.getEntries().get(0).getRank());
        assertEquals("active", res.getEntries().get(0).getUsername());
        assertEquals(2, res.getEntries().get(1).getRank());
        assertEquals("newcomer", res.getEntries().get(1).getUsername());
        assertEquals(0, res.getEntries().get(1).getPoints());
        assertEquals(2, res.getMyEntry().getRank());
        assertTrue(res.getMyEntry().isMe());
    }

    @Test
    void backfillUpgradesFirstAttemptBonusWhenOnlyPriorRunCodeExisted() {
        Submission accepted = new Submission();
        accepted.setId(21L);
        accepted.setUserId(5L);
        accepted.setProblemId(101L);
        accepted.setStatus(SubmissionStatus.ACCEPTED);

        ProblemSolved existing = solved(5L, 101L, Difficulty.MEDIUM, 25, false, LocalDateTime.of(2026, 12, 27, 15, 0));

        when(submissionRepository.findByProblemIdIsNotNullAndStatusOrderByCreatedAtAsc(SubmissionStatus.ACCEPTED))
                .thenReturn(List.of(accepted));
        when(problemSolvedRepository.findByUserIdAndProblemId(5L, 101L))
                .thenReturn(Optional.of(existing));
        when(submissionRepository.countByUserIdAndProblemIdAndTotalCountIsNotNullAndIdLessThan(5L, 101L, 21L))
                .thenReturn(0L);

        leaderboardService.backfillFromAcceptedSubmissions();

        assertTrue(existing.getFirstAttempt());
        assertEquals(30, existing.getPointsAwarded());
        verify(problemSolvedRepository).save(existing);
    }

    private ProblemSolved solved(Long userId, Long problemId, Difficulty diff, int pts, boolean first, LocalDateTime at) {
        ProblemSolved ps = new ProblemSolved();
        ps.setUserId(userId);
        ps.setProblemId(problemId);
        ps.setDifficulty(diff);
        ps.setPointsAwarded(pts);
        ps.setFirstAttempt(first);
        ps.setSolvedAt(at);
        return ps;
    }
}
