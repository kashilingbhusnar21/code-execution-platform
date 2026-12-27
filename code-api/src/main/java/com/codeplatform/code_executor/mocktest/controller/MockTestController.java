package com.codeplatform.code_executor.mocktest.controller;

import com.codeplatform.code_executor.mocktest.dto.MockTestDTOs.*;
import com.codeplatform.code_executor.mocktest.service.MockTestService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/mock-tests")
@CrossOrigin(origins = "*")
public class MockTestController {

    @Autowired
    private MockTestService mockTestService;

    @GetMapping
    public ResponseEntity<List<MockTestSummaryDTO>> listTests(HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("userId");
        return ResponseEntity.ok(mockTestService.listTests(userId));
    }

    @GetMapping("/{slug}/leaderboard")
    public ResponseEntity<MockLeaderboardResponseDTO> getLeaderboard(
            @PathVariable String slug,
            HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("userId");
        return ResponseEntity.ok(mockTestService.getTestLeaderboard(slug, userId));
    }

    @PostMapping("/{slug}/start")
    public ResponseEntity<AttemptStateDTO> startOrResumeAttempt(
            @PathVariable String slug,
            HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("userId");
        return ResponseEntity.ok(mockTestService.startOrResumeAttempt(slug, userId));
    }

    @GetMapping("/attempts/{attemptId}")
    public ResponseEntity<AttemptStateDTO> getAttempt(
            @PathVariable Long attemptId,
            HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("userId");
        return ResponseEntity.ok(mockTestService.getAttempt(attemptId, userId));
    }

    @PutMapping("/attempts/{attemptId}/progress")
    public ResponseEntity<SaveProgressResponse> saveDraftProgress(
            @PathVariable Long attemptId,
            @RequestBody(required = false) SaveProgressRequest body,
            HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("userId");
        return ResponseEntity.ok(mockTestService.saveDraftProgress(attemptId, userId, body));
    }

    @PostMapping("/attempts/{attemptId}/submit")
    public ResponseEntity<ScorecardDTO> submitAttempt(
            @PathVariable Long attemptId,
            @RequestBody(required = false) SubmitAttemptRequest body,
            HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("userId");
        return ResponseEntity.ok(mockTestService.submitAttempt(attemptId, userId, body));
    }

    @GetMapping("/attempts/{attemptId}/scorecard")
    public ResponseEntity<ScorecardDTO> getScorecard(
            @PathVariable Long attemptId,
            HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("userId");
        return ResponseEntity.ok(mockTestService.getScorecard(attemptId, userId));
    }
}
