package com.codeplatform.code_executor.mocktest.service;

import com.codeplatform.code_executor.entity.Problem;
import com.codeplatform.code_executor.entity.Submission;
import com.codeplatform.code_executor.entity.SubmissionStatus;
import com.codeplatform.code_executor.entity.User;
import com.codeplatform.code_executor.mocktest.dto.MockTestDTOs.*;
import com.codeplatform.code_executor.mocktest.entity.McqQuestion;
import com.codeplatform.code_executor.mocktest.entity.MockAttempt;
import com.codeplatform.code_executor.mocktest.entity.MockAttempt.AttemptStatus;
import com.codeplatform.code_executor.mocktest.entity.MockTest;
import com.codeplatform.code_executor.mocktest.repository.McqQuestionRepository;
import com.codeplatform.code_executor.mocktest.repository.MockAttemptRepository;
import com.codeplatform.code_executor.mocktest.repository.MockTestRepository;
import com.codeplatform.code_executor.repository.ProblemRepository;
import com.codeplatform.code_executor.repository.SubmissionRepository;
import com.codeplatform.code_executor.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.lang.reflect.Field;
import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MockTestServiceTest {

    @Mock private MockTestRepository mockTestRepository;
    @Mock private McqQuestionRepository mcqQuestionRepository;
    @Mock private MockAttemptRepository mockAttemptRepository;
    @Mock private ProblemRepository problemRepository;
    @Mock private SubmissionRepository submissionRepository;
    @Mock private UserRepository userRepository;

    @InjectMocks private MockTestService service;

    private LocalDateTime baseTime;
    private MockTest sampleTest;
    private McqQuestion q1;
    private McqQuestion q2;
    private Problem p1;

    @BeforeEach
    void setup() {
        baseTime = LocalDateTime.of(2026, 12, 27, 10, 0, 0);
        service.setNowSupplier(() -> baseTime);

        sampleTest = new MockTest();
        sampleTest.setId(1L);
        sampleTest.setSlug("tcs-nqt-mock");
        sampleTest.setTitle("TCS NQT-Style Mock Test");
        sampleTest.setCategory("SERVICE_BASED");
        sampleTest.setDurationMinutes(60);
        sampleTest.setMcqPoints(2);
        sampleTest.setCodingPoints(30);
        sampleTest.setMcqCodesJson("[\"Q1\",\"Q2\"]");
        sampleTest.setCodingTitlesJson("[\"Two Sum\"]");
        sampleTest.setPublished(true);

        q1 = new McqQuestion();
        q1.setCode("Q1");
        q1.setSubject("JAVA");
        q1.setDifficulty("EASY");
        q1.setQuestion("Question 1?");
        q1.setOptionsJson("[\"A\",\"B\",\"C\",\"D\"]");
        q1.setCorrectIndex(1);
        q1.setExplanation("Because B.");

        q2 = new McqQuestion();
        q2.setCode("Q2");
        q2.setSubject("SQL");
        q2.setDifficulty("MEDIUM");
        q2.setQuestion("Question 2?");
        q2.setOptionsJson("[\"W\",\"X\",\"Y\",\"Z\"]");
        q2.setCorrectIndex(3);
        q2.setExplanation("Because Z.");

        p1 = new Problem();
        p1.setId(10L);
        p1.setTitle("Two Sum");
        p1.setDifficulty(Problem.Difficulty.EASY);
    }

    @Test
    void startAttemptOmitsAnswersAndExplanationsAndSetsFirstAttemptLeaderboardFlag() {
        when(mockTestRepository.findBySlug("tcs-nqt-mock")).thenReturn(Optional.of(sampleTest));
        when(mockAttemptRepository.findByMockTestIdAndUserIdOrderByStartedAtDesc(1L, 7L))
                .thenReturn(Collections.emptyList());
        when(mockAttemptRepository.existsByMockTestIdAndUserIdAndStatusIn(eq(1L), eq(7L), anyCollection()))
                .thenReturn(false);
        when(mockAttemptRepository.save(any(MockAttempt.class))).thenAnswer(inv -> {
            MockAttempt a = inv.getArgument(0);
            a.setId(100L);
            return a;
        });
        when(mcqQuestionRepository.findByCodeIn(anyCollection())).thenReturn(List.of(q1, q2));
        when(problemRepository.findByTitle("Two Sum")).thenReturn(p1);
        when(submissionRepository.findByUserIdAndProblemIdInAndCreatedAtBetween(eq(7L), anyCollection(), any(), any()))
                .thenReturn(Collections.emptyList());

        AttemptStateDTO state = service.startOrResumeAttempt("tcs-nqt-mock", 7L);

        assertEquals(100L, state.attemptId());
        assertTrue(state.countsForLeaderboard());
        assertEquals(34, state.maxScore());
        assertEquals(baseTime.plusMinutes(60), state.expiresAt());
        assertEquals(2, state.mcqs().size());

        // Verify McqPromptDTO never exposes correctIndex or explanation
        Set<String> fields = new HashSet<>();
        for (Field f : McqPromptDTO.class.getDeclaredFields()) {
            fields.add(f.getName());
        }
        assertFalse(fields.contains("correctIndex"));
        assertFalse(fields.contains("explanation"));
    }

    @Test
    void secondAttemptDoesNotCountForLeaderboard() {
        when(mockTestRepository.findBySlug("tcs-nqt-mock")).thenReturn(Optional.of(sampleTest));
        when(mockAttemptRepository.findByMockTestIdAndUserIdOrderByStartedAtDesc(1L, 7L))
                .thenReturn(Collections.emptyList());
        when(mockAttemptRepository.existsByMockTestIdAndUserIdAndStatusIn(eq(1L), eq(7L), anyCollection()))
                .thenReturn(true);
        when(mockAttemptRepository.save(any(MockAttempt.class))).thenAnswer(inv -> {
            MockAttempt a = inv.getArgument(0);
            a.setId(101L);
            return a;
        });
        when(mcqQuestionRepository.findByCodeIn(anyCollection())).thenReturn(List.of(q1, q2));
        when(problemRepository.findByTitle("Two Sum")).thenReturn(p1);
        when(submissionRepository.findByUserIdAndProblemIdInAndCreatedAtBetween(eq(7L), anyCollection(), any(), any()))
                .thenReturn(Collections.emptyList());

        AttemptStateDTO state = service.startOrResumeAttempt("tcs-nqt-mock", 7L);
        assertFalse(state.countsForLeaderboard());
    }

    @Test
    void submitCalculatesPartialCodingCreditAndMcqScore() {
        MockAttempt attempt = new MockAttempt();
        attempt.setId(200L);
        attempt.setMockTestId(1L);
        attempt.setUserId(7L);
        attempt.setStartedAt(baseTime);
        attempt.setExpiresAt(baseTime.plusMinutes(60));
        attempt.setStatus(AttemptStatus.IN_PROGRESS);
        attempt.setAnswersJson("{}");
        attempt.setCodingResultsJson("[]");
        attempt.setCountsForLeaderboard(true);
        attempt.setTabSwitches(1);

        Submission partial = new Submission();
        partial.setProblemId(10L);
        partial.setStatus(SubmissionStatus.WRONG_ANSWER);
        partial.setPassedCount(2);
        partial.setTotalCount(5);

        User student = new User();
        student.setId(7L);
        student.setUsername("kashi");
        student.setEmail("hidden@example.com");

        when(mockAttemptRepository.findById(200L)).thenReturn(Optional.of(attempt));
        when(mockTestRepository.findById(1L)).thenReturn(Optional.of(sampleTest));
        when(mockTestRepository.findBySlug("tcs-nqt-mock")).thenReturn(Optional.of(sampleTest));
        when(mcqQuestionRepository.findByCodeIn(anyCollection())).thenReturn(List.of(q1, q2));
        when(problemRepository.findByTitle("Two Sum")).thenReturn(p1);
        when(submissionRepository.findByUserIdAndProblemIdInAndCreatedAtBetween(eq(7L), anyCollection(), any(), any()))
                .thenReturn(List.of(partial));
        when(mockAttemptRepository.save(any(MockAttempt.class))).thenAnswer(inv -> inv.getArgument(0));
        when(mockAttemptRepository.findByMockTestIdAndCountsForLeaderboardTrueAndStatusIn(eq(1L), anyCollection()))
                .thenReturn(new ArrayList<>(List.of(attempt)));
        when(userRepository.findAllById(anyCollection())).thenReturn(List.of(student));

        service.setNowSupplier(() -> baseTime.plusMinutes(20));
        ScorecardDTO card = service.submitAttempt(200L, 7L,
                new SubmitAttemptRequest(Map.of("Q1", 1, "Q2", 0), 3));

        assertEquals("SUBMITTED", card.status());
        assertEquals(2, card.mcqScore());       // Q1 right (+2), Q2 wrong (0)
        assertEquals(12, card.codingScore());   // round(30 * 2 / 5) = 12
        assertEquals(14, card.totalScore());
        assertEquals(34, card.maxScore());
        assertEquals(3, card.tabSwitches());
        assertEquals(1, card.rank());
        assertEquals(2, card.subjectBreakdown().size());
    }

    @Test
    void expiredDraftSaveAutoFinalizesAndBlocksLateAnswers() {
        MockAttempt attempt = new MockAttempt();
        attempt.setId(300L);
        attempt.setMockTestId(1L);
        attempt.setUserId(7L);
        attempt.setStartedAt(baseTime);
        attempt.setExpiresAt(baseTime.plusMinutes(60));
        attempt.setStatus(AttemptStatus.IN_PROGRESS);
        attempt.setAnswersJson("{\"Q1\":1}");
        attempt.setCodingResultsJson("[]");
        attempt.setTabSwitches(0);

        when(mockAttemptRepository.findById(300L)).thenReturn(Optional.of(attempt));
        when(mockTestRepository.findById(1L)).thenReturn(Optional.of(sampleTest));
        when(mcqQuestionRepository.findByCodeIn(anyCollection())).thenReturn(List.of(q1, q2));
        when(problemRepository.findByTitle("Two Sum")).thenReturn(p1);
        when(submissionRepository.findByUserIdAndProblemIdInAndCreatedAtBetween(eq(7L), anyCollection(), any(), any()))
                .thenReturn(Collections.emptyList());
        when(mockAttemptRepository.save(any(MockAttempt.class))).thenAnswer(inv -> inv.getArgument(0));

        // 2 minutes past expiry
        service.setNowSupplier(() -> baseTime.plusMinutes(62));
        SaveProgressResponse resp = service.saveDraftProgress(300L, 7L,
                new SaveProgressRequest(Map.of("Q2", 3), 2));

        assertFalse(resp.saved());
        assertTrue(resp.expired());
        assertEquals("EXPIRED", resp.status());
        assertEquals(2, attempt.getMcqScore()); // only saved Q1 counted, late Q2 ignored
    }

    @Test
    void leaderboardNeverExposesEmailsAndOrdersByScoreThenTime() {
        MockAttempt a1 = new MockAttempt();
        a1.setId(1L); a1.setUserId(1L); a1.setTotalScore(40); a1.setMaxScore(60);
        a1.setMcqScore(10); a1.setCodingScore(30);
        a1.setStartedAt(baseTime); a1.setSubmittedAt(baseTime.plusMinutes(40));
        a1.setStatus(AttemptStatus.SUBMITTED); a1.setCountsForLeaderboard(true);

        MockAttempt a2 = new MockAttempt();
        a2.setId(2L); a2.setUserId(2L); a2.setTotalScore(40); a2.setMaxScore(60);
        a2.setMcqScore(10); a2.setCodingScore(30);
        a2.setStartedAt(baseTime); a2.setSubmittedAt(baseTime.plusMinutes(25));
        a2.setStatus(AttemptStatus.SUBMITTED); a2.setCountsForLeaderboard(true);

        User u1 = new User(); u1.setId(1L); u1.setUsername("alice"); u1.setEmail("alice@secret.com");
        User u2 = new User(); u2.setId(2L); u2.setUsername("bob"); u2.setEmail("bob@secret.com");

        when(mockTestRepository.findBySlug("tcs-nqt-mock")).thenReturn(Optional.of(sampleTest));
        when(mockAttemptRepository.findByMockTestIdAndCountsForLeaderboardTrueAndStatusIn(eq(1L), anyCollection()))
                .thenReturn(new ArrayList<>(List.of(a1, a2)));
        when(userRepository.findAllById(anyCollection())).thenReturn(List.of(u1, u2));

        MockLeaderboardResponseDTO lb = service.getTestLeaderboard("tcs-nqt-mock", 1L);
        assertEquals("bob", lb.entries().get(0).username()); // faster tie-break wins #1
        assertEquals(1, lb.entries().get(0).rank());
        assertEquals("alice", lb.entries().get(1).username());
        assertTrue(lb.entries().get(1).isCurrentUser());
        assertEquals(2, lb.currentUserEntry().rank());

        for (Field f : MockLeaderboardEntryDTO.class.getDeclaredFields()) {
            assertFalse(f.getName().toLowerCase().contains("email"));
        }
    }
}
