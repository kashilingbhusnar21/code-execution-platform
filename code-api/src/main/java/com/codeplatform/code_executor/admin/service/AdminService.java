package com.codeplatform.code_executor.admin.service;

import com.codeplatform.code_executor.admin.dto.AdminDTOs.*;
import com.codeplatform.code_executor.company.repository.CompanyRepository;
import com.codeplatform.code_executor.entity.Problem;
import com.codeplatform.code_executor.entity.Submission;
import com.codeplatform.code_executor.entity.SubmissionStatus;
import com.codeplatform.code_executor.entity.User;
import com.codeplatform.code_executor.leaderboard.repository.ProblemSolvedRepository;
import com.codeplatform.code_executor.mocktest.repository.MockAttemptRepository;
import com.codeplatform.code_executor.pattern.repository.DsaPatternRepository;
import com.codeplatform.code_executor.repository.EmailVerificationTokenRepository;
import com.codeplatform.code_executor.repository.PasswordResetTokenRepository;
import com.codeplatform.code_executor.repository.ProblemRepository;
import com.codeplatform.code_executor.repository.SubmissionRepository;
import com.codeplatform.code_executor.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private static final Logger logger = LoggerFactory.getLogger(AdminService.class);

    @Autowired
    private UserRepository userRepository;
    @Autowired
    private SubmissionRepository submissionRepository;
    @Autowired
    private ProblemRepository problemRepository;
    @Autowired
    private CompanyRepository companyRepository;
    @Autowired
    private DsaPatternRepository patternRepository;
    @Autowired
    private ProblemSolvedRepository problemSolvedRepository;
    @Autowired
    private MockAttemptRepository mockAttemptRepository;
    @Autowired
    private PasswordResetTokenRepository passwordResetTokenRepository;
    @Autowired
    private EmailVerificationTokenRepository emailVerificationTokenRepository;

    @Transactional(readOnly = true)
    public OverviewDTO getOverview() {
        List<User> users = userRepository.findAll();
        List<Submission> submissions = submissionRepository.findAll();

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime startOfToday = LocalDate.now().atStartOfDay();
        LocalDateTime last24h = now.minusHours(24);
        LocalDateTime last7d = now.minusDays(7);

        long newUsers7d = users.stream()
                .filter(u -> u.getCreatedAt() != null && !u.getCreatedAt().isBefore(last7d))
                .count();

        Set<Long> active24h = new HashSet<>();
        Set<Long> active7d = new HashSet<>();
        long submissionsToday = 0;
        long accepted = 0;
        long pendingOrRunning = 0;
        long errorOrTle = 0;

        Map<String, Long> languageBreakdown = new TreeMap<>();
        Map<String, Long> statusBreakdown = new LinkedHashMap<>();

        for (Submission s : submissions) {
            if (s.getCreatedAt() != null) {
                if (!s.getCreatedAt().isBefore(startOfToday)) submissionsToday++;
                if (!s.getCreatedAt().isBefore(last24h)) active24h.add(s.getUserId());
                if (!s.getCreatedAt().isBefore(last7d)) active7d.add(s.getUserId());
            }

            String lang = s.getLanguage() == null ? "unknown" : s.getLanguage().toLowerCase();
            languageBreakdown.merge(lang, 1L, Long::sum);

            SubmissionStatus st = s.getStatus();
            String stKey = st == null ? "UNKNOWN" : st.name();
            statusBreakdown.merge(stKey, 1L, Long::sum);

            if (st == SubmissionStatus.ACCEPTED) accepted++;
            else if (st == SubmissionStatus.PENDING || st == SubmissionStatus.RUNNING) pendingOrRunning++;
            else if (st == SubmissionStatus.ERROR || st == SubmissionStatus.TIME_LIMIT_EXCEEDED
                    || st == SubmissionStatus.TIMEOUT || st == SubmissionStatus.RUNTIME_ERROR) errorOrTle++;
        }

        double acceptanceRate = submissions.isEmpty() ? 0.0
                : Math.round(((double) accepted / submissions.size()) * 1000.0) / 10.0;

        return new OverviewDTO(
                users.size(),
                newUsers7d,
                active24h.size(),
                active7d.size(),
                submissions.size(),
                submissionsToday,
                accepted,
                pendingOrRunning,
                errorOrTle,
                acceptanceRate,
                problemRepository.count(),
                companyRepository.count(),
                patternRepository.count(),
                languageBreakdown,
                statusBreakdown
        );
    }

    @Transactional(readOnly = true)
    public List<UserRowDTO> getUsers(String search) {
        String q = search == null ? "" : search.trim().toLowerCase();
        List<User> users = userRepository.findAll();
        List<Submission> submissions = submissionRepository.findAll();

        Map<Long, Long> totalByUser = new HashMap<>();
        Map<Long, Long> acceptedByUser = new HashMap<>();
        Map<Long, Set<Long>> solvedProblemsByUser = new HashMap<>();

        for (Submission s : submissions) {
            totalByUser.merge(s.getUserId(), 1L, Long::sum);
            if (s.getStatus() == SubmissionStatus.ACCEPTED) {
                acceptedByUser.merge(s.getUserId(), 1L, Long::sum);
                if (s.getProblemId() != null) {
                    solvedProblemsByUser.computeIfAbsent(s.getUserId(), k -> new HashSet<>()).add(s.getProblemId());
                }
            }
        }

        return users.stream()
                .filter(u -> q.isEmpty()
                        || (u.getUsername() != null && u.getUsername().toLowerCase().contains(q))
                        || (u.getEmail() != null && u.getEmail().toLowerCase().contains(q)))
                .map(u -> {
                    long total = totalByUser.getOrDefault(u.getId(), 0L);
                    long ac = acceptedByUser.getOrDefault(u.getId(), 0L);
                    long solved = solvedProblemsByUser.getOrDefault(u.getId(), Collections.emptySet()).size();
                    double acc = total == 0 ? 0.0 : Math.round(((double) ac / total) * 1000.0) / 10.0;
                    String role = u.getRole() != null ? u.getRole().name() : User.Role.USER.name();
                    int streak = u.getStreakCount() != null ? u.getStreakCount() : 0;
                    return new UserRowDTO(
                            u.getId(), u.getUsername(), u.getEmail(), role,
                            streak, u.getLastSubmissionDate(), u.getCreatedAt(),
                            total, solved, acc
                    );
                })
                .sorted(Comparator.comparingLong(UserRowDTO::solvedCount).reversed()
                        .thenComparing(Comparator.comparingLong(UserRowDTO::totalSubmissions).reversed())
                        .thenComparing(UserRowDTO::id))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<SubmissionRowDTO> getRecentSubmissions(String status, String language, int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 200));
        String statusFilter = status == null ? "" : status.trim().toUpperCase();
        String langFilter = language == null ? "" : language.trim().toLowerCase();

        Map<Long, String> usernames = userRepository.findAll().stream()
                .collect(Collectors.toMap(User::getId, u -> u.getUsername() == null ? "Student" : u.getUsername(), (a, b) -> a));
        Map<Long, String> problemTitles = problemRepository.findAll().stream()
                .collect(Collectors.toMap(Problem::getId, Problem::getTitle, (a, b) -> a));

        return submissionRepository.findAll().stream()
                .filter(s -> statusFilter.isEmpty() || (s.getStatus() != null && s.getStatus().name().equals(statusFilter)))
                .filter(s -> langFilter.isEmpty() || (s.getLanguage() != null && s.getLanguage().toLowerCase().equals(langFilter)))
                .sorted(Comparator.comparing(Submission::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder()))
                        .thenComparing(Submission::getId, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(safeLimit)
                .map(s -> new SubmissionRowDTO(
                        s.getId(),
                        s.getUserId(),
                        usernames.getOrDefault(s.getUserId(), "User #" + s.getUserId()),
                        s.getProblemId(),
                        s.getProblemId() == null ? "Playground Editor" : problemTitles.getOrDefault(s.getProblemId(), "Problem #" + s.getProblemId()),
                        s.getLanguage(),
                        s.getStatus() == null ? "UNKNOWN" : s.getStatus().name(),
                        s.getPassedCount(),
                        s.getTotalCount(),
                        s.getExecutionTime(),
                        s.getCreatedAt()
                ))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProblemHealthRowDTO> getProblemHealth() {
        List<Problem> problems = problemRepository.findAll();
        List<Submission> submissions = submissionRepository.findAll();

        Map<Long, List<Submission>> byProblem = submissions.stream()
                .filter(s -> s.getProblemId() != null)
                .collect(Collectors.groupingBy(Submission::getProblemId));

        List<ProblemHealthRowDTO> rows = new ArrayList<>();
        for (Problem p : problems) {
            List<Submission> list = byProblem.getOrDefault(p.getId(), Collections.emptyList());
            long attempts = list.size();
            Set<Long> solvers = new HashSet<>();
            long ac = 0;
            long execSum = 0;
            long execCount = 0;
            Map<String, Long> failures = new HashMap<>();

            for (Submission s : list) {
                if (s.getStatus() == SubmissionStatus.ACCEPTED) {
                    ac++;
                    solvers.add(s.getUserId());
                } else if (s.getStatus() != null && s.getStatus() != SubmissionStatus.PENDING && s.getStatus() != SubmissionStatus.RUNNING) {
                    failures.merge(s.getStatus().name(), 1L, Long::sum);
                }
                if (s.getExecutionTime() != null && s.getExecutionTime() > 0) {
                    execSum += s.getExecutionTime();
                    execCount++;
                }
            }

            double solveRate = attempts == 0 ? 0.0 : Math.round(((double) ac / attempts) * 1000.0) / 10.0;
            long avgExec = execCount == 0 ? 0L : Math.round((double) execSum / execCount);
            String topFailure = failures.entrySet().stream()
                    .max(Map.Entry.comparingByValue())
                    .map(Map.Entry::getKey)
                    .orElse("—");

            rows.add(new ProblemHealthRowDTO(
                    p.getId(), p.getTitle(), p.getDifficulty().name(),
                    attempts, solvers.size(), solveRate, avgExec, topFailure
            ));
        }

        rows.sort(Comparator.comparingLong(ProblemHealthRowDTO::attempts).reversed()
                .thenComparing(ProblemHealthRowDTO::title));
        return rows;
    }

    @Transactional
    public void deleteUser(Long targetUserId, Long currentAdminId) {
        if (targetUserId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid user ID.");
        }
        if (Objects.equals(targetUserId, currentAdminId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot delete your own admin account.");
        }
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
        if (target.getRole() == User.Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot delete an admin account.");
        }

        submissionRepository.deleteByUserId(targetUserId);
        problemSolvedRepository.deleteByUserId(targetUserId);
        mockAttemptRepository.deleteByUserId(targetUserId);
        passwordResetTokenRepository.deleteByUserId(targetUserId);
        if (target.getEmail() != null && !target.getEmail().isBlank()) {
            emailVerificationTokenRepository.deleteByEmail(target.getEmail().trim().toLowerCase());
        }
        userRepository.delete(target);
        logger.info("Admin userId={} deleted user account userId={}", currentAdminId, targetUserId);
    }
}
