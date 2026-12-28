package com.codeplatform.code_executor.feedback.dto;

import java.time.LocalDateTime;

public final class FeedbackDTOs {

    private FeedbackDTOs() {
    }

    public record CreateFeedbackRequest(
            String type,
            String message,
            String pagePath
    ) {
    }

    public record UpdateFeedbackStatusRequest(
            String status
    ) {
    }

    public record FeedbackResponseDTO(
            Long id,
            Long userId,
            String username,
            String type,
            String message,
            String pagePath,
            String status,
            LocalDateTime createdAt
    ) {
    }
}
