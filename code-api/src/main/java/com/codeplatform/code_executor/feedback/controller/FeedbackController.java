package com.codeplatform.code_executor.feedback.controller;

import com.codeplatform.code_executor.feedback.dto.FeedbackDTOs.CreateFeedbackRequest;
import com.codeplatform.code_executor.feedback.dto.FeedbackDTOs.FeedbackResponseDTO;
import com.codeplatform.code_executor.feedback.dto.FeedbackDTOs.UpdateFeedbackStatusRequest;
import com.codeplatform.code_executor.feedback.service.FeedbackService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
public class FeedbackController {

    @Autowired
    private FeedbackService feedbackService;

    @PostMapping("/api/feedback")
    public ResponseEntity<?> submitFeedback(
            @RequestBody CreateFeedbackRequest request,
            HttpServletRequest httpRequest
    ) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        try {
            FeedbackResponseDTO saved = feedbackService.submitFeedback(userId, request);
            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode()).body(Map.of("message", e.getReason() != null ? e.getReason() : "Request rejected"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/api/admin/feedback")
    public ResponseEntity<?> listAdminFeedback(@RequestParam(required = false) String type) {
        try {
            List<FeedbackResponseDTO> items = feedbackService.listFeedback(type);
            return ResponseEntity.ok(items);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PutMapping("/api/admin/feedback/{id}/status")
    public ResponseEntity<?> updateFeedbackStatus(
            @PathVariable Long id,
            @RequestBody UpdateFeedbackStatusRequest request
    ) {
        try {
            String status = request != null ? request.status() : null;
            return ResponseEntity.ok(feedbackService.updateStatus(id, status));
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode()).body(Map.of("message", e.getReason() != null ? e.getReason() : "Not found"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @DeleteMapping("/api/admin/feedback/{id}")
    public ResponseEntity<?> deleteFeedback(@PathVariable Long id) {
        try {
            feedbackService.deleteFeedback(id);
            return ResponseEntity.ok(Map.of("message", "Feedback deleted"));
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode()).body(Map.of("message", e.getReason() != null ? e.getReason() : "Not found"));
        }
    }
}
