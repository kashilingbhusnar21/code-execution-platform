package com.codeplatform.code_executor.service;

import com.codeplatform.code_executor.config.RabbitMQConfig;
import com.codeplatform.code_executor.dto.CodeResultMessage;
import com.codeplatform.code_executor.entity.Submission;
import com.codeplatform.code_executor.entity.SubmissionStatus;
import com.codeplatform.code_executor.entity.User;
import com.codeplatform.code_executor.leaderboard.service.LeaderboardService;
import com.codeplatform.code_executor.repository.SubmissionRepository;
import com.codeplatform.code_executor.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

@Service
public class RabbitMQResultConsumerService {

    private static final Logger logger = LoggerFactory.getLogger(RabbitMQResultConsumerService.class);

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SseEmitterService sseEmitterService;

    @Autowired
    private LeaderboardService leaderboardService;

    @RabbitListener(queues = RabbitMQConfig.CODE_RESULT_QUEUE)
    public void handleCodeResult(CodeResultMessage result) {
        logger.info("Received code result: submissionId={}, status={}", 
                result.getSubmissionId(), result.getStatus());

        try {
            Submission submission = submissionRepository.findById(result.getSubmissionId()).orElse(null);
            
            if (submission == null) {
                logger.error("Submission not found for id: {}", result.getSubmissionId());
                return;
            }

            if (submission.getStatus() != SubmissionStatus.PENDING
                    && submission.getStatus() != SubmissionStatus.RUNNING) {
                logger.info("Submission {} already finalized with status {}, ignoring duplicate result.",
                        submission.getId(), submission.getStatus());
                return;
            }

            // Update submission with results
            submission.setOutput(result.getOutput());
            submission.setExecutionTime(result.getExecutionTimeMs());
            if (result.getPassedCount() != null) {
                submission.setPassedCount(result.getPassedCount());
            }
            if (result.getTotalCount() != null) {
                submission.setTotalCount(result.getTotalCount());
            }
            if (result.getErrorMessage() != null) {
                submission.setErrorDetails(result.getErrorMessage());
            }

            // Map status string to enum
            String statusStr = result.getStatus();
            if ("ACCEPTED".equalsIgnoreCase(statusStr)) {
                submission.setStatus(SubmissionStatus.ACCEPTED);
            } else if ("WRONG_ANSWER".equalsIgnoreCase(statusStr)) {
                submission.setStatus(SubmissionStatus.WRONG_ANSWER);
            } else if ("COMPILE_ERROR".equalsIgnoreCase(statusStr) || "COMPILATION_ERROR".equalsIgnoreCase(statusStr)) {
                submission.setStatus(SubmissionStatus.COMPILE_ERROR);
            } else if ("TIME_LIMIT_EXCEEDED".equalsIgnoreCase(statusStr) || "TIMEOUT".equalsIgnoreCase(statusStr)) {
                submission.setStatus(SubmissionStatus.TIME_LIMIT_EXCEEDED);
            } else if ("RUNTIME_ERROR".equalsIgnoreCase(statusStr)) {
                submission.setStatus(SubmissionStatus.RUNTIME_ERROR);
            } else if ("SUCCESS".equalsIgnoreCase(statusStr)) {
                submission.setStatus(SubmissionStatus.SUCCESS);
            } else {
                submission.setStatus(SubmissionStatus.ERROR);
            }

            submissionRepository.save(submission);
            logger.info("Submission updated successfully: id={}, status={}, passed={}/{}",
                    submission.getId(), submission.getStatus(), submission.getPassedCount(), submission.getTotalCount());

            sseEmitterService.sendVerdict(submission.getId(), result);

            // Update user streak on ACCEPTED or standalone SUCCESS
            if (submission.getStatus() == SubmissionStatus.ACCEPTED ||
                    (submission.getProblemId() == null && submission.getStatus() == SubmissionStatus.SUCCESS)) {
                updateUserStreak(submission.getUserId());
            }

            // Record unique solve points for the leaderboard (ignores re-solves and standalone editor runs)
            if (submission.getStatus() == SubmissionStatus.ACCEPTED && submission.getProblemId() != null) {
                leaderboardService.recordAcceptedSolve(
                        submission.getUserId(),
                        submission.getProblemId(),
                        submission.getId(),
                        submission.getCreatedAt()
                );
            }

        } catch (ObjectOptimisticLockingFailureException e) {
            logger.info("Concurrent update detected for submissionId={}, another worker's result was already saved.",
                    result.getSubmissionId());
        } catch (Exception e) {
            logger.error("Error processing code result: submissionId={}", result.getSubmissionId(), e);
            throw new RuntimeException("Failed to persist code result for submissionId=" + result.getSubmissionId(), e);
        }
    }

    private void updateUserStreak(Long userId) {
        try {
            User user = userRepository.findById(userId).orElse(null);
            if (user == null) {
                logger.error("User not found for id: {}", userId);
                return;
            }

            LocalDate today = LocalDate.now();
            LocalDate lastSubmission = user.getLastSubmissionDate();

            if (lastSubmission == null) {
                // First submission
                user.setStreakCount(1);
                user.setLastSubmissionDate(today);
            } else if (lastSubmission.equals(today)) {
                // Already submitted today, no change
                logger.info("User {} already submitted today, streak unchanged: {}", userId, user.getStreakCount());
                return;
            } else if (lastSubmission.equals(today.minusDays(1))) {
                // Submitted yesterday, increment streak
                user.setStreakCount(user.getStreakCount() + 1);
                user.setLastSubmissionDate(today);
                logger.info("User {} streak incremented to {}", userId, user.getStreakCount());
            } else {
                // Streak broken, reset to 1
                user.setStreakCount(1);
                user.setLastSubmissionDate(today);
                logger.info("User {} streak reset to 1 (last submission was {})", userId, lastSubmission);
            }

            userRepository.save(user);
            logger.info("User streak updated: userId={}, streak={}", userId, user.getStreakCount());

        } catch (Exception e) {
            logger.error("Error updating user streak for userId={}", userId, e);
        }
    }
}
