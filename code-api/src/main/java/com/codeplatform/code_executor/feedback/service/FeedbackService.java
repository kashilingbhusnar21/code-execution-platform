package com.codeplatform.code_executor.feedback.service;

import com.codeplatform.code_executor.entity.User;
import com.codeplatform.code_executor.feedback.dto.FeedbackDTOs.CreateFeedbackRequest;
import com.codeplatform.code_executor.feedback.dto.FeedbackDTOs.FeedbackResponseDTO;
import com.codeplatform.code_executor.feedback.entity.Feedback;
import com.codeplatform.code_executor.feedback.entity.Feedback.FeedbackStatus;
import com.codeplatform.code_executor.feedback.entity.Feedback.FeedbackType;
import com.codeplatform.code_executor.feedback.repository.FeedbackRepository;
import com.codeplatform.code_executor.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class FeedbackService {

    public static final int MIN_MESSAGE_LENGTH = 10;
    public static final int MAX_MESSAGE_LENGTH = 1000;
    public static final int MAX_PAGE_PATH_LENGTH = 255;
    public static final int MAX_PER_WINDOW = 5;
    public static final long WINDOW_MS = 15 * 60_000L;

    private final ConcurrentHashMap<Long, Deque<Long>> userBuckets = new ConcurrentHashMap<>();

    @Autowired
    private FeedbackRepository feedbackRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional
    public FeedbackResponseDTO submitFeedback(Long userId, CreateFeedbackRequest request) {
        if (userId == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        if (request == null) {
            throw new IllegalArgumentException("Feedback request is required");
        }

        FeedbackType type = parseType(request.type());
        String message = request.message() == null ? "" : request.message().trim();
        if (message.length() < MIN_MESSAGE_LENGTH) {
            throw new IllegalArgumentException("Please write at least " + MIN_MESSAGE_LENGTH + " characters.");
        }
        if (message.length() > MAX_MESSAGE_LENGTH) {
            throw new IllegalArgumentException("Feedback must be " + MAX_MESSAGE_LENGTH + " characters or fewer.");
        }

        enforceRateLimit(userId, System.currentTimeMillis());

        User user = userRepository.findById(userId).orElse(null);
        String username = (user != null && user.getUsername() != null && !user.getUsername().isBlank())
                ? user.getUsername()
                : "Student";

        Feedback feedback = new Feedback();
        feedback.setUserId(userId);
        feedback.setUsername(username);
        feedback.setType(type);
        feedback.setMessage(message);
        feedback.setPagePath(sanitizePagePath(request.pagePath()));
        feedback.setStatus(FeedbackStatus.NEW);
        feedback.setCreatedAt(LocalDateTime.now());

        return toDto(feedbackRepository.save(feedback));
    }

    @Transactional(readOnly = true)
    public List<FeedbackResponseDTO> listFeedback(String typeFilter) {
        List<Feedback> items;
        if (typeFilter != null && !typeFilter.isBlank() && !"ALL".equalsIgnoreCase(typeFilter.trim())) {
            FeedbackType type = parseType(typeFilter);
            items = feedbackRepository.findByTypeOrderByCreatedAtDesc(type);
        } else {
            items = feedbackRepository.findAllByOrderByCreatedAtDesc();
        }
        return items.stream().map(this::toDto).toList();
    }

    @Transactional
    public FeedbackResponseDTO updateStatus(Long id, String statusRaw) {
        Feedback feedback = feedbackRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Feedback not found"));
        FeedbackStatus nextStatus = parseStatus(statusRaw);
        feedback.setStatus(nextStatus);
        return toDto(feedbackRepository.save(feedback));
    }

    @Transactional
    public void deleteFeedback(Long id) {
        if (!feedbackRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Feedback not found");
        }
        feedbackRepository.deleteById(id);
    }

    void enforceRateLimit(Long userId, long nowMs) {
        if (userBuckets.size() > 1_000) {
            long cutoff = nowMs - WINDOW_MS;
            userBuckets.entrySet().removeIf(entry -> {
                Deque<Long> dq = entry.getValue();
                synchronized (dq) {
                    while (!dq.isEmpty() && dq.peekFirst() <= cutoff) {
                        dq.pollFirst();
                    }
                    return dq.isEmpty();
                }
            });
        }

        Deque<Long> dq = userBuckets.computeIfAbsent(userId, k -> new ArrayDeque<>());
        synchronized (dq) {
            long cutoff = nowMs - WINDOW_MS;
            while (!dq.isEmpty() && dq.peekFirst() <= cutoff) {
                dq.pollFirst();
            }
            if (dq.size() >= MAX_PER_WINDOW) {
                long waitMs = Math.max(1_000L, (dq.peekFirst() + WINDOW_MS) - nowMs);
                long waitMin = Math.max(1L, (long) Math.ceil(waitMs / 60_000.0));
                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Too many feedback submissions. Please wait about " + waitMin + " min and try again."
                );
            }
            dq.addLast(nowMs);
        }
    }

    private FeedbackType parseType(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Feedback type is required (BUG, SUGGESTION, or REVIEW).");
        }
        try {
            return FeedbackType.valueOf(raw.trim().toUpperCase(Locale.ENGLISH));
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Invalid feedback type. Use BUG, SUGGESTION, or REVIEW.");
        }
    }

    private FeedbackStatus parseStatus(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Status is required (NEW or REVIEWED).");
        }
        try {
            return FeedbackStatus.valueOf(raw.trim().toUpperCase(Locale.ENGLISH));
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Invalid status. Use NEW or REVIEWED.");
        }
    }

    private String sanitizePagePath(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String trimmed = raw.trim();
        if (!trimmed.startsWith("/")) {
            trimmed = "/" + trimmed;
        }
        return trimmed.length() > MAX_PAGE_PATH_LENGTH
                ? trimmed.substring(0, MAX_PAGE_PATH_LENGTH)
                : trimmed;
    }

    private FeedbackResponseDTO toDto(Feedback f) {
        return new FeedbackResponseDTO(
                f.getId(),
                f.getUserId(),
                f.getUsername(),
                f.getType().name(),
                f.getMessage(),
                f.getPagePath(),
                f.getStatus().name(),
                f.getCreatedAt()
        );
    }
}
