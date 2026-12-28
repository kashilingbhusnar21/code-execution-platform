package com.codeplatform.code_executor.feedback;

import com.codeplatform.code_executor.entity.User;
import com.codeplatform.code_executor.feedback.dto.FeedbackDTOs.CreateFeedbackRequest;
import com.codeplatform.code_executor.feedback.dto.FeedbackDTOs.FeedbackResponseDTO;
import com.codeplatform.code_executor.feedback.entity.Feedback;
import com.codeplatform.code_executor.feedback.entity.Feedback.FeedbackStatus;
import com.codeplatform.code_executor.feedback.entity.Feedback.FeedbackType;
import com.codeplatform.code_executor.feedback.repository.FeedbackRepository;
import com.codeplatform.code_executor.feedback.service.FeedbackService;
import com.codeplatform.code_executor.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FeedbackServiceTest {

    @Mock
    private FeedbackRepository feedbackRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private FeedbackService feedbackService;

    @Test
    void submitsValidFeedbackAndSanitizesPath() {
        User u = new User();
        u.setId(7L);
        u.setUsername("rohan");
        when(userRepository.findById(7L)).thenReturn(Optional.of(u));
        when(feedbackRepository.save(any(Feedback.class))).thenAnswer(inv -> {
            Feedback f = inv.getArgument(0);
            f.setId(101L);
            return f;
        });

        FeedbackResponseDTO res = feedbackService.submitFeedback(
                7L,
                new CreateFeedbackRequest("bug", "Submit button stayed stuck on Java run.", "problems/42")
        );

        assertEquals(101L, res.id());
        assertEquals("rohan", res.username());
        assertEquals("BUG", res.type());
        assertEquals("/problems/42", res.pagePath());
        assertEquals("NEW", res.status());
    }

    @Test
    void rejectsShortMessageAndInvalidType() {
        assertThrows(IllegalArgumentException.class, () ->
                feedbackService.submitFeedback(1L, new CreateFeedbackRequest("REVIEW", "Too short", "/home")));
        assertThrows(IllegalArgumentException.class, () ->
                feedbackService.submitFeedback(1L, new CreateFeedbackRequest("SPAM", "Valid length feedback text here.", "/home")));
        verifyNoInteractions(feedbackRepository);
    }

    @Test
    void rateLimitsAfterFiveSubmissionsPerWindow() {
        User u = new User();
        u.setId(9L);
        u.setUsername("neha");
        when(userRepository.findById(9L)).thenReturn(Optional.of(u));
        when(feedbackRepository.save(any(Feedback.class))).thenAnswer(inv -> inv.getArgument(0));

        for (int i = 0; i < 5; i++) {
            feedbackService.submitFeedback(
                    9L,
                    new CreateFeedbackRequest("SUGGESTION", "Helpful suggestion number " + i + " here.", "/home")
            );
        }

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () ->
                feedbackService.submitFeedback(
                        9L,
                        new CreateFeedbackRequest("SUGGESTION", "Sixth suggestion should be rate limited.", "/home")
                ));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, ex.getStatusCode());
    }

    @Test
    void updatesStatusAndDeletesExistingFeedback() {
        Feedback existing = new Feedback();
        existing.setId(5L);
        existing.setUserId(2L);
        existing.setUsername("amit");
        existing.setType(FeedbackType.REVIEW);
        existing.setMessage("Really helpful placement sheet!");
        existing.setStatus(FeedbackStatus.NEW);

        when(feedbackRepository.findById(5L)).thenReturn(Optional.of(existing));
        when(feedbackRepository.save(any(Feedback.class))).thenAnswer(inv -> inv.getArgument(0));

        FeedbackResponseDTO updated = feedbackService.updateStatus(5L, "reviewed");
        assertEquals("REVIEWED", updated.status());

        when(feedbackRepository.existsById(5L)).thenReturn(true);
        feedbackService.deleteFeedback(5L);
        verify(feedbackRepository).deleteById(5L);
    }
}
