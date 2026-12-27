package com.codeplatform.code_executor.controller;

import com.codeplatform.code_executor.dto.CodeResponse;
import com.codeplatform.code_executor.dto.CodeSubmissionMessage;
import com.codeplatform.code_executor.dto.RunResponse;
import com.codeplatform.code_executor.dto.TestCaseItem;
import com.codeplatform.code_executor.dto.TestCaseResultItem;
import com.codeplatform.code_executor.entity.Problem;
import com.codeplatform.code_executor.entity.Submission;
import com.codeplatform.code_executor.entity.SubmissionStatus;
import com.codeplatform.code_executor.entity.TestCase;
import com.codeplatform.code_executor.model.CodeRequest;
import com.codeplatform.code_executor.repository.ProblemRepository;
import com.codeplatform.code_executor.repository.SubmissionRepository;
import com.codeplatform.code_executor.repository.TestCaseRepository;
import com.codeplatform.code_executor.security.CodeRateLimiter;
import com.codeplatform.code_executor.service.CodeExecutionService;
import com.codeplatform.code_executor.service.RabbitMQProducerService;
import com.codeplatform.code_executor.service.S3Service;
import com.codeplatform.code_executor.service.SseEmitterService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/code")
public class CodeExecutionController {

    private static final Logger logger = LoggerFactory.getLogger(CodeExecutionController.class);
    private static final int MAX_CODE_CHARS = 65_536;
    private static final int MAX_INPUT_CHARS = 16_384;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired
    private CodeRateLimiter codeRateLimiter;

    @Autowired
    private CodeExecutionService codeExecutionService;

    @Autowired
    private S3Service s3Service;

    @Autowired
    private RabbitMQProducerService rabbitMQProducerService;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private ProblemRepository problemRepository;

    @Autowired
    private TestCaseRepository testCaseRepository;

    @Autowired
    private SseEmitterService sseEmitterService;

    @PostMapping("/run")
    public ResponseEntity<RunResponse> executeCode(@RequestBody CodeRequest request, HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");

        logger.info("Received code execution request (Run Code): language={}, userId={}",
                request.getLanguage(), userId);

        if (request.getCode() == null || request.getCode().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(RunResponse.error("Error: code is required"));
        }

        if (request.getLanguage() == null || request.getLanguage().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(RunResponse.error("Error: language is required"));
        }

        if (userId == null) {
            return ResponseEntity.badRequest().body(RunResponse.error("Error: userId is required"));
        }

        if (request.getCode().length() > MAX_CODE_CHARS) {
            return ResponseEntity.badRequest().body(RunResponse.error("Error: code exceeds 64 KB limit"));
        }

        if (request.getInput() != null && request.getInput().length() > MAX_INPUT_CHARS) {
            return ResponseEntity.badRequest().body(RunResponse.error("Error: input exceeds 16 KB limit"));
        }

        CodeRateLimiter.RateLimitResult limit = codeRateLimiter.tryAcquireRun(userId);
        if (!limit.allowed()) {
            return ResponseEntity.status(429)
                    .header("Retry-After", String.valueOf(limit.retryAfterSeconds()))
                    .body(RunResponse.error("Too many run requests. Please wait " + limit.retryAfterSeconds() + "s and try again."));
        }

        // Upload source code to AWS S3 if reachable
        String s3Key = null;
        try {
            s3Key = s3Service.uploadCode(request.getCode(), userId, request.getLanguage());
        } catch (Exception e) {
            logger.warn("S3 upload skipped or unavailable for Run Code: {}", e.getMessage());
        }

        // Create submission record with PENDING status
        Submission submission = new Submission(
                userId,
                request.getLanguage().toLowerCase(),
                s3Key != null ? s3Key : "pending_" + userId + "_" + Instant.now().toEpochMilli(),
                null,
                SubmissionStatus.PENDING,
                null
        );
        if (request.getProblemId() != null) {
            submission.setProblemId(request.getProblemId());
        }
        submissionRepository.save(submission);
        logger.info("Submission created for Run Code with PENDING status: id={}", submission.getId());

        // Resolve problemTitle if problemId is provided
        String problemTitle = null;
        if (request.getProblemId() != null) {
            problemTitle = problemRepository.findById(request.getProblemId())
                    .map(Problem::getTitle)
                    .orElse(null);
        } else if (request.getProblemTitle() != null && !request.getProblemTitle().isEmpty()) {
            problemTitle = request.getProblemTitle();
        }

        // Send to RabbitMQ for async processing (mode = RUN)
        CodeSubmissionMessage message = new CodeSubmissionMessage(
                submission.getId(),
                request.getLanguage(),
                request.getCode(),
                request.getInput(),
                userId,
                request.getProblemId(),
                problemTitle,
                "RUN",
                null
        );
        return enqueueSubmission(
                submission,
                message,
                "Submission queued for execution. Use the submission ID to check status."
        );
    }

    @PostMapping("/submit")
    public ResponseEntity<RunResponse> submitCode(@RequestBody CodeRequest request, HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");

        logger.info("Received code submission request (Submit Evaluation): language={}, problemId={}, userId={}",
                request.getLanguage(), request.getProblemId(), userId);

        if (request.getCode() == null || request.getCode().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(RunResponse.error("Error: code is required"));
        }

        if (request.getLanguage() == null || request.getLanguage().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(RunResponse.error("Error: language is required"));
        }

        if (userId == null) {
            return ResponseEntity.badRequest().body(RunResponse.error("Error: userId is required"));
        }

        if (request.getProblemId() == null) {
            return ResponseEntity.badRequest().body(RunResponse.error("Error: problemId is required for submission"));
        }

        if (request.getCode().length() > MAX_CODE_CHARS) {
            return ResponseEntity.badRequest().body(RunResponse.error("Error: code exceeds 64 KB limit"));
        }

        CodeRateLimiter.RateLimitResult limit = codeRateLimiter.tryAcquireSubmit(userId);
        if (!limit.allowed()) {
            return ResponseEntity.status(429)
                    .header("Retry-After", String.valueOf(limit.retryAfterSeconds()))
                    .body(RunResponse.error("Too many submissions. Please wait " + limit.retryAfterSeconds() + "s and try again."));
        }

        Problem problem = problemRepository.findById(request.getProblemId()).orElse(null);
        if (problem == null) {
            return ResponseEntity.badRequest().body(RunResponse.error("Error: Problem not found with id " + request.getProblemId()));
        }

        List<TestCase> testCases = testCaseRepository.findByProblem(problem);
        if (testCases == null || testCases.isEmpty()) {
            return ResponseEntity.badRequest().body(RunResponse.error("Error: No test cases found for problem " + problem.getTitle()));
        }

        // Upload source code to AWS S3 if reachable
        String s3Key = null;
        try {
            s3Key = s3Service.uploadCode(request.getCode(), userId, request.getLanguage());
        } catch (Exception e) {
            logger.warn("S3 upload skipped or unavailable for Submit Code: {}", e.getMessage());
        }

        // Create submission record with PENDING status
        Submission submission = new Submission(
                userId,
                request.getLanguage().toLowerCase(),
                s3Key != null ? s3Key : "pending_" + userId + "_" + Instant.now().toEpochMilli(),
                null,
                SubmissionStatus.PENDING,
                null
        );
        submission.setProblemId(problem.getId());
        submission.setTotalCount(testCases.size());
        submission.setPassedCount(0);
        submissionRepository.save(submission);
        logger.info("Submission created for Submit with PENDING status: id={}, problemId={}, totalCases={}",
                submission.getId(), problem.getId(), testCases.size());

        // Prepare test cases for worker evaluation
        List<TestCaseItem> testCaseItems = testCases.stream()
                .map(tc -> new TestCaseItem(
                        tc.getId(),
                        tc.getInput(),
                        tc.getExpectedOutput(),
                        tc.getIsSample(),
                        tc.getIsHidden()
                ))
                .collect(Collectors.toList());

        // Send to RabbitMQ with mode = "SUBMIT"
        CodeSubmissionMessage message = new CodeSubmissionMessage(
                submission.getId(),
                request.getLanguage(),
                request.getCode(),
                null,
                userId,
                problem.getId(),
                problem.getTitle(),
                "SUBMIT",
                testCaseItems
        );
        return enqueueSubmission(
                submission,
                message,
                "Submission queued for evaluation. Checking results..."
        );
    }

    private ResponseEntity<RunResponse> enqueueSubmission(
            Submission submission,
            CodeSubmissionMessage message,
            String queuedOutputMessage) {
        try {
            rabbitMQProducerService.sendCodeSubmission(message);
            RunResponse response = new RunResponse();
            response.setOutput(queuedOutputMessage);
            response.setStatus("PENDING");
            response.setExecutionTimeMs(0L);
            response.setSubmissionId(submission.getId());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Failed to publish submission {} to RabbitMQ: {}", submission.getId(), e.getMessage(), e);
            submission.setStatus(SubmissionStatus.ERROR);
            submission.setErrorDetails("Execution queue temporarily unavailable. Please try again.");
            submissionRepository.save(submission);
            return ResponseEntity.status(503)
                    .body(RunResponse.error("Execution service temporarily unavailable. Please try again."));
        }
    }

    @GetMapping("/history")
    public ResponseEntity<List<CodeResponse>> getHistory(
            @RequestParam(required = false) Long problemId,
            HttpServletRequest httpRequest
    ) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        logger.info("Received history request - userId: {}, problemId: {}", userId, problemId);

        if (userId == null) {
            logger.error("userId is null - JWT filter may not be working");
            return ResponseEntity.badRequest().build();
        }

        List<Submission> submissions;
        if (problemId != null) {
            submissions = submissionRepository.findByUserIdAndProblemIdOrderByCreatedAtDesc(userId, problemId);
        } else {
            submissions = codeExecutionService.getHistoryByUserId(userId);
        }
        logger.info("Found {} submissions for userId: {}, problemId: {}", submissions.size(), userId, problemId);

        List<CodeResponse> responses = submissions.stream()
                .map(sub -> {
                    CodeResponse res = new CodeResponse(
                            sub.getId(),
                            sub.getLanguage(),
                            sub.getOutput(),
                            sub.getStatus().name(),
                            sub.getCreatedAt(),
                            sub.getExecutionTime()
                    );
                    res.setProblemId(sub.getProblemId());
                    res.setPassedCount(sub.getPassedCount());
                    res.setTotalCount(sub.getTotalCount());
                    res.setErrorDetails(sub.getErrorDetails());
                    return res;
                })
                .collect(Collectors.toList());

        return ResponseEntity.ok(responses);
    }

    @GetMapping("/{id}")
    public ResponseEntity<String> getCodeById(@PathVariable Long id, HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        logger.info("Received code retrieval request for id: {}, userId: {}", id, userId);

        try {
            String code = codeExecutionService.getCodeById(id, userId);
            return ResponseEntity.ok(code);
        } catch (Exception e) {
            logger.error("Error retrieving code: {}", e.getMessage());
            return ResponseEntity.badRequest().body("Error: " + e.getMessage());
        }
    }

    @GetMapping("/status/{id}")
    public ResponseEntity<CodeResponse> getSubmissionStatus(@PathVariable Long id, HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        logger.info("Received status check request for id: {}, userId: {}", id, userId);

        Submission submission = submissionRepository.findByIdAndUserId(id, userId).orElse(null);
        if (submission == null) {
            return ResponseEntity.notFound().build();
        }

        List<TestCaseResultItem> testCaseResults = null;
        String outputStr = submission.getOutput();
        if (outputStr != null && outputStr.trim().startsWith("[")) {
            try {
                testCaseResults = objectMapper.readValue(outputStr, new TypeReference<List<TestCaseResultItem>>() {});
            } catch (Exception ignored) {
                // Not a JSON test case array, leave as plain output
            }
        }

        CodeResponse response = new CodeResponse(
                submission.getId(),
                submission.getLanguage(),
                outputStr,
                submission.getStatus().name(),
                submission.getCreatedAt(),
                submission.getExecutionTime(),
                submission.getProblemId(),
                submission.getPassedCount(),
                submission.getTotalCount(),
                submission.getErrorDetails(),
                testCaseResults
        );

        return ResponseEntity.ok(response);
    }

    @GetMapping(value = "/stream/{id}", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public ResponseEntity<SseEmitter> streamSubmissionStatus(@PathVariable Long id, HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        Submission submission = submissionRepository.findByIdAndUserId(id, userId).orElse(null);
        if (submission == null) {
            return ResponseEntity.notFound().build();
        }

        SseEmitter emitter = sseEmitterService.createEmitter(id);
        if (submission.getStatus() != SubmissionStatus.PENDING) {
            com.codeplatform.code_executor.dto.CodeResultMessage completed = new com.codeplatform.code_executor.dto.CodeResultMessage();
            completed.setSubmissionId(submission.getId());
            completed.setStatus(submission.getStatus().name());
            completed.setOutput(submission.getOutput());
            completed.setExecutionTimeMs(submission.getExecutionTime());
            completed.setPassedCount(submission.getPassedCount());
            completed.setTotalCount(submission.getTotalCount());
            completed.setErrorMessage(submission.getErrorDetails());
            sseEmitterService.sendVerdict(id, completed);
        }

        return ResponseEntity.ok(emitter);
    }
}
