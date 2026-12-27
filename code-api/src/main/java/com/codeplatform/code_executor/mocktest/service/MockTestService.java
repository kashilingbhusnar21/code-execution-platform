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
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Supplier;
import java.util.stream.Collectors;

@Service
public class MockTestService {

    static final int SUBMISSION_GRACE_SECONDS = 15;
    private static final List<AttemptStatus> COMPLETED_STATUSES =
            List.of(AttemptStatus.SUBMITTED, AttemptStatus.EXPIRED);

    private final ObjectMapper objectMapper = new ObjectMapper();
    private Supplier<LocalDateTime> nowSupplier = LocalDateTime::now;

    @Autowired
    private MockTestRepository mockTestRepository;

    @Autowired
    private McqQuestionRepository mcqQuestionRepository;

    @Autowired
    private MockAttemptRepository mockAttemptRepository;

    @Autowired
    private ProblemRepository problemRepository;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private UserRepository userRepository;

    void setNowSupplier(Supplier<LocalDateTime> nowSupplier) {
        this.nowSupplier = nowSupplier;
    }

    @Transactional
    public List<MockTestSummaryDTO> listTests(Long userId) {
        LocalDateTime now = nowSupplier.get();
        List<MockTest> tests = mockTestRepository.findByPublishedTrueOrderByDisplayOrderAsc();
        List<MockTestSummaryDTO> result = new ArrayList<>();

        for (MockTest test : tests) {
            List<String> mcqCodes = readStringList(test.getMcqCodesJson());
            List<String> codingTitles = readStringList(test.getCodingTitlesJson());
            int maxScore = mcqCodes.size() * test.getMcqPoints() + codingTitles.size() * test.getCodingPoints();

            long participantCount = mockAttemptRepository
                    .findByMockTestIdAndCountsForLeaderboardTrueAndStatusIn(test.getId(), COMPLETED_STATUSES)
                    .size();

            Integer bestScore = null;
            int completedCount = 0;
            Long activeAttemptId = null;
            LocalDateTime activeExpiresAt = null;
            Long latestScorecardAttemptId = null;

            if (userId != null) {
                List<MockAttempt> userAttempts = mockAttemptRepository
                        .findByMockTestIdAndUserIdOrderByStartedAtDesc(test.getId(), userId);
                for (MockAttempt a : userAttempts) {
                    if (a.getStatus() == AttemptStatus.IN_PROGRESS && !now.isBefore(a.getExpiresAt())) {
                        finalizeAttempt(a, test, null, null, now, true);
                    }
                    if (a.getStatus() == AttemptStatus.IN_PROGRESS) {
                        if (activeAttemptId == null) {
                            activeAttemptId = a.getId();
                            activeExpiresAt = a.getExpiresAt();
                        }
                    } else {
                        completedCount++;
                        if (latestScorecardAttemptId == null) {
                            latestScorecardAttemptId = a.getId();
                        }
                        if (bestScore == null || a.getTotalScore() > bestScore) {
                            bestScore = a.getTotalScore();
                        }
                    }
                }
            }

            result.add(new MockTestSummaryDTO(
                    test.getId(),
                    test.getSlug(),
                    test.getTitle(),
                    test.getSubtitle(),
                    test.getCompanySlug(),
                    test.getCategory(),
                    test.getDurationMinutes(),
                    mcqCodes.size(),
                    codingTitles.size(),
                    test.getMcqPoints(),
                    test.getCodingPoints(),
                    maxScore,
                    participantCount,
                    bestScore,
                    completedCount,
                    activeAttemptId,
                    activeExpiresAt,
                    latestScorecardAttemptId
            ));
        }

        return result;
    }

    @Transactional
    public AttemptStateDTO startOrResumeAttempt(String slug, Long userId) {
        LocalDateTime now = nowSupplier.get();
        MockTest test = getPublishedTestBySlug(slug);

        List<MockAttempt> existing = mockAttemptRepository
                .findByMockTestIdAndUserIdOrderByStartedAtDesc(test.getId(), userId);

        for (MockAttempt attempt : existing) {
            if (attempt.getStatus() == AttemptStatus.IN_PROGRESS) {
                if (now.isBefore(attempt.getExpiresAt())) {
                    return buildAttemptState(attempt, test, now);
                } else {
                    finalizeAttempt(attempt, test, null, null, now, true);
                }
            }
        }

        List<String> mcqCodes = readStringList(test.getMcqCodesJson());
        List<String> codingTitles = readStringList(test.getCodingTitlesJson());
        int maxScore = mcqCodes.size() * test.getMcqPoints() + codingTitles.size() * test.getCodingPoints();

        boolean hasCompletedBefore = mockAttemptRepository
                .existsByMockTestIdAndUserIdAndStatusIn(test.getId(), userId, COMPLETED_STATUSES);

        MockAttempt created = new MockAttempt();
        created.setMockTestId(test.getId());
        created.setUserId(userId);
        created.setStartedAt(now);
        created.setExpiresAt(now.plusMinutes(test.getDurationMinutes()));
        created.setStatus(AttemptStatus.IN_PROGRESS);
        created.setAnswersJson("{}");
        created.setCodingResultsJson("[]");
        created.setMcqScore(0);
        created.setCodingScore(0);
        created.setTotalScore(0);
        created.setMaxScore(maxScore);
        created.setTabSwitches(0);
        created.setCountsForLeaderboard(!hasCompletedBefore);
        created = mockAttemptRepository.save(created);

        return buildAttemptState(created, test, now);
    }

    @Transactional
    public AttemptStateDTO getAttempt(Long attemptId, Long userId) {
        LocalDateTime now = nowSupplier.get();
        MockAttempt attempt = getOwnedAttempt(attemptId, userId);
        MockTest test = getTestById(attempt.getMockTestId());

        if (attempt.getStatus() == AttemptStatus.IN_PROGRESS && !now.isBefore(attempt.getExpiresAt())) {
            finalizeAttempt(attempt, test, null, null, now, true);
        }
        return buildAttemptState(attempt, test, now);
    }

    @Transactional
    public SaveProgressResponse saveDraftProgress(Long attemptId, Long userId, SaveProgressRequest req) {
        LocalDateTime now = nowSupplier.get();
        MockAttempt attempt = getOwnedAttempt(attemptId, userId);
        MockTest test = getTestById(attempt.getMockTestId());

        if (attempt.getStatus() != AttemptStatus.IN_PROGRESS) {
            return new SaveProgressResponse(false, attempt.getStatus() == AttemptStatus.EXPIRED,
                    attempt.getStatus().name(), attempt.getTabSwitches(), now);
        }

        if (!now.isBefore(attempt.getExpiresAt())) {
            finalizeAttempt(attempt, test, null, req != null ? req.tabSwitches() : null, now, true);
            return new SaveProgressResponse(false, true, attempt.getStatus().name(), attempt.getTabSwitches(), now);
        }

        Map<String, Integer> merged = readAnswersMap(attempt.getAnswersJson());
        if (req != null && req.answers() != null) {
            Set<String> validCodes = new HashSet<>(readStringList(test.getMcqCodesJson()));
            for (Map.Entry<String, Integer> e : req.answers().entrySet()) {
                if (!validCodes.contains(e.getKey())) continue;
                Integer val = e.getValue();
                if (val == null) {
                    merged.remove(e.getKey());
                } else if (val >= 0 && val <= 3) {
                    merged.put(e.getKey(), val);
                }
            }
            attempt.setAnswersJson(writeJson(merged));
        }

        if (req != null && req.tabSwitches() != null) {
            attempt.setTabSwitches(Math.max(attempt.getTabSwitches(), Math.max(0, req.tabSwitches())));
        }

        mockAttemptRepository.save(attempt);
        return new SaveProgressResponse(true, false, attempt.getStatus().name(), attempt.getTabSwitches(), now);
    }

    @Transactional
    public ScorecardDTO submitAttempt(Long attemptId, Long userId, SubmitAttemptRequest req) {
        LocalDateTime now = nowSupplier.get();
        MockAttempt attempt = getOwnedAttempt(attemptId, userId);
        MockTest test = getTestById(attempt.getMockTestId());

        if (attempt.getStatus() == AttemptStatus.IN_PROGRESS) {
            boolean withinGrace = !now.isAfter(attempt.getExpiresAt().plusSeconds(SUBMISSION_GRACE_SECONDS));
            boolean forceExpired = now.isAfter(attempt.getExpiresAt());
            Map<String, Integer> incomingAnswers = (withinGrace && req != null) ? req.answers() : null;
            Integer incomingSwitches = req != null ? req.tabSwitches() : null;
            finalizeAttempt(attempt, test, incomingAnswers, incomingSwitches, now, forceExpired);
        }

        return buildScorecard(attempt, test);
    }

    @Transactional
    public ScorecardDTO getScorecard(Long attemptId, Long userId) {
        LocalDateTime now = nowSupplier.get();
        MockAttempt attempt = getOwnedAttempt(attemptId, userId);
        MockTest test = getTestById(attempt.getMockTestId());

        if (attempt.getStatus() == AttemptStatus.IN_PROGRESS) {
            if (!now.isBefore(attempt.getExpiresAt())) {
                finalizeAttempt(attempt, test, null, null, now, true);
            } else {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Attempt is still in progress. Submit it to view the scorecard.");
            }
        }
        return buildScorecard(attempt, test);
    }

    @Transactional(readOnly = true)
    public MockLeaderboardResponseDTO getTestLeaderboard(String slug, Long currentUserId) {
        MockTest test = getPublishedTestBySlug(slug);
        List<MockAttempt> rankedAttempts = mockAttemptRepository
                .findByMockTestIdAndCountsForLeaderboardTrueAndStatusIn(test.getId(), COMPLETED_STATUSES);

        List<String> mcqCodes = readStringList(test.getMcqCodesJson());
        List<String> codingTitles = readStringList(test.getCodingTitlesJson());
        int maxScore = mcqCodes.size() * test.getMcqPoints() + codingTitles.size() * test.getCodingPoints();

        rankedAttempts.sort(Comparator
                .comparingInt(MockAttempt::getTotalScore).reversed()
                .thenComparingLong(this::computeTimeTakenSeconds)
                .thenComparing(MockAttempt::getSubmittedAt, Comparator.nullsLast(Comparator.naturalOrder())));

        Set<Long> userIds = rankedAttempts.stream().map(MockAttempt::getUserId).collect(Collectors.toSet());
        Map<Long, String> usernames = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, User::getUsername, (a, b) -> a));

        List<MockLeaderboardEntryDTO> entries = new ArrayList<>();
        MockLeaderboardEntryDTO currentUserEntry = null;
        int rank = 1;
        for (MockAttempt a : rankedAttempts) {
            boolean isCurrent = currentUserId != null && currentUserId.equals(a.getUserId());
            String username = usernames.getOrDefault(a.getUserId(), "Student");
            MockLeaderboardEntryDTO entry = new MockLeaderboardEntryDTO(
                    rank++,
                    a.getUserId(),
                    username,
                    a.getTotalScore(),
                    a.getMaxScore(),
                    a.getMcqScore(),
                    a.getCodingScore(),
                    computeTimeTakenSeconds(a),
                    a.getStatus().name(),
                    isCurrent
            );
            if (isCurrent) {
                currentUserEntry = entry;
            }
            if (entries.size() < 100) {
                entries.add(entry);
            }
        }

        return new MockLeaderboardResponseDTO(
                test.getSlug(),
                test.getTitle(),
                maxScore,
                rankedAttempts.size(),
                currentUserEntry,
                entries
        );
    }

    private void finalizeAttempt(
            MockAttempt attempt,
            MockTest test,
            Map<String, Integer> incomingAnswers,
            Integer incomingTabSwitches,
            LocalDateTime now,
            boolean markExpired
    ) {
        List<String> mcqCodes = readStringList(test.getMcqCodesJson());
        Set<String> validCodes = new HashSet<>(mcqCodes);
        Map<String, Integer> answers = readAnswersMap(attempt.getAnswersJson());
        if (incomingAnswers != null) {
            for (Map.Entry<String, Integer> e : incomingAnswers.entrySet()) {
                if (!validCodes.contains(e.getKey())) continue;
                Integer val = e.getValue();
                if (val == null) {
                    answers.remove(e.getKey());
                } else if (val >= 0 && val <= 3) {
                    answers.put(e.getKey(), val);
                }
            }
        }

        if (incomingTabSwitches != null) {
            attempt.setTabSwitches(Math.max(attempt.getTabSwitches(), Math.max(0, incomingTabSwitches)));
        }

        Map<String, McqQuestion> mcqByCode = mcqCodes.isEmpty()
                ? Collections.emptyMap()
                : mcqQuestionRepository.findByCodeIn(mcqCodes).stream()
                        .collect(Collectors.toMap(McqQuestion::getCode, q -> q, (a, b) -> a));

        int mcqScore = 0;
        for (String code : mcqCodes) {
            McqQuestion q = mcqByCode.get(code);
            Integer picked = answers.get(code);
            if (q != null && picked != null && picked == q.getCorrectIndex()) {
                mcqScore += test.getMcqPoints();
            }
        }

        List<CodingResultDTO> codingResults = evaluateCodingProblems(attempt, test);
        int codingScore = codingResults.stream().mapToInt(CodingResultDTO::earnedPoints).sum();

        int maxScore = mcqCodes.size() * test.getMcqPoints()
                + codingResults.size() * test.getCodingPoints();

        attempt.setAnswersJson(writeJson(answers));
        attempt.setCodingResultsJson(writeJson(codingResults));
        attempt.setMcqScore(mcqScore);
        attempt.setCodingScore(codingScore);
        attempt.setTotalScore(mcqScore + codingScore);
        attempt.setMaxScore(maxScore);
        attempt.setSubmittedAt(markExpired && now.isAfter(attempt.getExpiresAt()) ? attempt.getExpiresAt() : now);
        attempt.setStatus(markExpired ? AttemptStatus.EXPIRED : AttemptStatus.SUBMITTED);
        mockAttemptRepository.save(attempt);
    }

    private List<CodingResultDTO> evaluateCodingProblems(MockAttempt attempt, MockTest test) {
        List<String> titles = readStringList(test.getCodingTitlesJson());
        if (titles.isEmpty()) {
            return Collections.emptyList();
        }

        Map<String, Problem> problemsByTitle = resolveProblemsByTitle(titles);
        List<Long> problemIds = titles.stream()
                .map(problemsByTitle::get)
                .filter(Objects::nonNull)
                .map(Problem::getId)
                .toList();

        LocalDateTime windowEnd = attempt.getExpiresAt().plusSeconds(SUBMISSION_GRACE_SECONDS);
        List<Submission> submissions = problemIds.isEmpty()
                ? Collections.emptyList()
                : submissionRepository.findByUserIdAndProblemIdInAndCreatedAtBetween(
                        attempt.getUserId(), problemIds, attempt.getStartedAt(), windowEnd);

        // Exclude "Run Code" rows (totalCount == null) so only real Submit evaluations count as coding attempts
        Map<Long, List<Submission>> subsByProblem = submissions.stream()
                .filter(s -> s.getProblemId() != null
                        && (s.getTotalCount() != null || s.getStatus() == SubmissionStatus.ACCEPTED))
                .collect(Collectors.groupingBy(Submission::getProblemId));

        List<CodingResultDTO> results = new ArrayList<>();
        for (String title : titles) {
            Problem p = problemsByTitle.get(title);
            if (p == null) {
                results.add(new CodingResultDTO(null, title, "MEDIUM", test.getCodingPoints(),
                        0, 0, 0, "NOT_FOUND", 0));
                continue;
            }
            List<Submission> pSubs = subsByProblem.getOrDefault(p.getId(), Collections.emptyList());
            int bestPassed = 0;
            int bestTotal = 0;
            int bestPoints = 0;
            String bestStatus = pSubs.isEmpty() ? "NOT_ATTEMPTED" : pSubs.get(0).getStatus().name();
            boolean accepted = false;

            for (Submission s : pSubs) {
                int passed = s.getPassedCount() != null ? s.getPassedCount() : 0;
                int total = s.getTotalCount() != null ? s.getTotalCount() : 0;
                if (s.getStatus() == SubmissionStatus.ACCEPTED) {
                    accepted = true;
                    bestPoints = test.getCodingPoints();
                    if (total > 0) {
                        bestPassed = total;
                        bestTotal = total;
                    }
                    bestStatus = SubmissionStatus.ACCEPTED.name();
                } else if (!accepted) {
                    int pts = total > 0
                            ? (int) Math.round((double) test.getCodingPoints() * Math.min(passed, total) / total)
                            : 0;
                    if (pts > bestPoints || (pts == bestPoints && passed > bestPassed)) {
                        bestPoints = pts;
                        bestPassed = passed;
                        bestTotal = total;
                        bestStatus = s.getStatus().name();
                    } else if (bestTotal == 0 && total > 0) {
                        bestTotal = total;
                    }
                }
            }

            results.add(new CodingResultDTO(
                    p.getId(),
                    p.getTitle(),
                    p.getDifficulty().name(),
                    test.getCodingPoints(),
                    bestPoints,
                    bestPassed,
                    bestTotal,
                    bestStatus,
                    pSubs.size()
            ));
        }
        return results;
    }

    private AttemptStateDTO buildAttemptState(MockAttempt attempt, MockTest test, LocalDateTime now) {
        List<String> mcqCodes = readStringList(test.getMcqCodesJson());
        Map<String, McqQuestion> mcqByCode = mcqCodes.isEmpty()
                ? Collections.emptyMap()
                : mcqQuestionRepository.findByCodeIn(mcqCodes).stream()
                        .collect(Collectors.toMap(McqQuestion::getCode, q -> q, (a, b) -> a));

        List<McqPromptDTO> mcqPrompts = new ArrayList<>();
        for (String code : mcqCodes) {
            McqQuestion q = mcqByCode.get(code);
            if (q == null) continue;
            mcqPrompts.add(new McqPromptDTO(
                    q.getCode(),
                    q.getSubject(),
                    q.getDifficulty(),
                    q.getQuestion(),
                    readStringList(q.getOptionsJson())
            ));
        }

        List<CodingResultDTO> liveCoding = evaluateCodingProblems(attempt, test);
        List<CodingProblemPromptDTO> codingPrompts = liveCoding.stream()
                .map(r -> new CodingProblemPromptDTO(
                        r.problemId(),
                        r.title(),
                        r.difficulty(),
                        r.maxPoints(),
                        r.bestPassedCount(),
                        r.totalCount(),
                        r.bestStatus(),
                        r.attempts(),
                        r.earnedPoints()
                ))
                .toList();

        return new AttemptStateDTO(
                attempt.getId(),
                test.getSlug(),
                test.getTitle(),
                test.getCategory(),
                attempt.getStatus().name(),
                attempt.getStartedAt(),
                attempt.getExpiresAt(),
                now,
                test.getDurationMinutes(),
                test.getMcqPoints(),
                test.getCodingPoints(),
                attempt.getMaxScore(),
                attempt.getTabSwitches(),
                attempt.isCountsForLeaderboard(),
                mcqPrompts,
                readAnswersMap(attempt.getAnswersJson()),
                codingPrompts
        );
    }

    private ScorecardDTO buildScorecard(MockAttempt attempt, MockTest test) {
        List<String> mcqCodes = readStringList(test.getMcqCodesJson());
        Map<String, Integer> answers = readAnswersMap(attempt.getAnswersJson());
        Map<String, McqQuestion> mcqByCode = mcqCodes.isEmpty()
                ? Collections.emptyMap()
                : mcqQuestionRepository.findByCodeIn(mcqCodes).stream()
                        .collect(Collectors.toMap(McqQuestion::getCode, q -> q, (a, b) -> a));

        List<McqReviewDTO> review = new ArrayList<>();
        Map<String, int[]> subjectStats = new LinkedHashMap<>();
        int mcqCorrect = 0;
        int mcqAnswered = 0;

        for (String code : mcqCodes) {
            McqQuestion q = mcqByCode.get(code);
            if (q == null) continue;
            Integer picked = answers.get(code);
            boolean answered = picked != null;
            boolean correct = answered && picked == q.getCorrectIndex();
            if (answered) mcqAnswered++;
            if (correct) mcqCorrect++;

            int[] stats = subjectStats.computeIfAbsent(q.getSubject(), k -> new int[3]);
            stats[0]++; // total
            if (answered) stats[1]++; // answered
            if (correct) stats[2]++; // correct

            review.add(new McqReviewDTO(
                    q.getCode(),
                    q.getSubject(),
                    q.getDifficulty(),
                    q.getQuestion(),
                    readStringList(q.getOptionsJson()),
                    picked,
                    q.getCorrectIndex(),
                    correct,
                    q.getExplanation()
            ));
        }

        List<SubjectAccuracyDTO> breakdown = subjectStats.entrySet().stream()
                .map(e -> {
                    int total = e.getValue()[0];
                    int answered = e.getValue()[1];
                    int correct = e.getValue()[2];
                    double pct = total > 0 ? Math.round((correct * 1000.0) / total) / 10.0 : 0.0;
                    return new SubjectAccuracyDTO(e.getKey(), total, answered, correct, pct);
                })
                .toList();

        List<CodingResultDTO> codingResults = readCodingResults(attempt.getCodingResultsJson());
        if (codingResults.isEmpty()) {
            codingResults = evaluateCodingProblems(attempt, test);
        }

        MockLeaderboardResponseDTO lb = getTestLeaderboard(test.getSlug(), attempt.getUserId());
        Integer rank = (attempt.isCountsForLeaderboard() && lb.currentUserEntry() != null)
                ? lb.currentUserEntry().rank()
                : null;

        return new ScorecardDTO(
                attempt.getId(),
                test.getSlug(),
                test.getTitle(),
                test.getCompanySlug(),
                attempt.getStatus().name(),
                attempt.getStartedAt(),
                attempt.getSubmittedAt(),
                attempt.getExpiresAt(),
                computeTimeTakenSeconds(attempt),
                attempt.getMcqScore(),
                mcqCodes.size() * test.getMcqPoints(),
                attempt.getCodingScore(),
                codingResults.size() * test.getCodingPoints(),
                attempt.getTotalScore(),
                attempt.getMaxScore(),
                mcqCorrect,
                review.size(),
                mcqAnswered,
                attempt.getTabSwitches(),
                attempt.isCountsForLeaderboard(),
                rank,
                lb.totalParticipants(),
                breakdown,
                codingResults,
                review
        );
    }

    private Map<String, Problem> resolveProblemsByTitle(List<String> titles) {
        Map<String, Problem> map = new HashMap<>();
        for (String title : titles) {
            Problem p = problemRepository.findByTitle(title);
            if (p != null) {
                map.put(title, p);
            }
        }
        return map;
    }

    private MockTest getPublishedTestBySlug(String slug) {
        return mockTestRepository.findBySlug(slug)
                .filter(MockTest::isPublished)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mock test not found: " + slug));
    }

    private MockTest getTestById(Long id) {
        return mockTestRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mock test not found"));
    }

    private MockAttempt getOwnedAttempt(Long attemptId, Long userId) {
        MockAttempt attempt = mockAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mock attempt not found"));
        if (!Objects.equals(attempt.getUserId(), userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this attempt");
        }
        return attempt;
    }

    private long computeTimeTakenSeconds(MockAttempt a) {
        LocalDateTime end = a.getSubmittedAt() != null ? a.getSubmittedAt() : a.getExpiresAt();
        if (a.getStartedAt() == null || end == null) return 0L;
        return Math.max(0L, Duration.between(a.getStartedAt(), end).getSeconds());
    }

    private List<String> readStringList(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    private Map<String, Integer> readAnswersMap(String json) {
        if (json == null || json.isBlank()) return new LinkedHashMap<>();
        try {
            return new LinkedHashMap<>(objectMapper.readValue(json, new TypeReference<Map<String, Integer>>() {}));
        } catch (Exception e) {
            return new LinkedHashMap<>();
        }
    }

    private List<CodingResultDTO> readCodingResults(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    private String writeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            return "{}";
        }
    }
}
