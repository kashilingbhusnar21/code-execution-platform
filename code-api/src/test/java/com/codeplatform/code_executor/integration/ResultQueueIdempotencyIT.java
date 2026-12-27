package com.codeplatform.code_executor.integration;

import com.codeplatform.code_executor.config.RabbitMQConfig;
import com.codeplatform.code_executor.dto.CodeResultMessage;
import com.codeplatform.code_executor.entity.Submission;
import com.codeplatform.code_executor.entity.SubmissionStatus;
import com.codeplatform.code_executor.entity.User;
import com.codeplatform.code_executor.repository.SubmissionRepository;
import com.codeplatform.code_executor.repository.UserRepository;
import com.codeplatform.code_executor.service.RabbitMQProducerService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.amqp.core.QueueInformation;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitAdmin;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@Tag("integration")
@SpringBootTest
class ResultQueueIdempotencyIT {

    @Autowired
    private RabbitMQProducerService producerService;

    @Autowired
    private ConnectionFactory connectionFactory;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private UserRepository userRepository;

    private RabbitAdmin rabbitAdmin;
    private Long createdSubmissionId;
    private Long createdUserId;

    @BeforeEach
    void setUp() {
        rabbitAdmin = new RabbitAdmin(connectionFactory);
        rabbitAdmin.purgeQueue(RabbitMQConfig.CODE_RESULT_QUEUE, false);
    }

    @AfterEach
    void tearDown() {
        if (createdSubmissionId != null) {
            submissionRepository.deleteById(createdSubmissionId);
            createdSubmissionId = null;
        }
        if (createdUserId != null) {
            userRepository.deleteById(createdUserId);
            createdUserId = null;
        }
    }

    @Test
    void duplicateSubmissionIdOnResultQueue_isIgnoredIdempotently() throws InterruptedException {
        User user = new User();
        user.setUsername("idemp-user");
        user.setEmail("idemp-" + UUID.randomUUID() + "@test.local");
        user.setPassword("pw");
        user.setStreakCount(0);
        user = userRepository.saveAndFlush(user);
        createdUserId = user.getId();

        Submission submission = new Submission(
                user.getId(), "java", "test/Main.java", null, SubmissionStatus.PENDING, null
        );
        submission.setProblemId(1L);
        submission = submissionRepository.saveAndFlush(submission);
        createdSubmissionId = submission.getId();

        CodeResultMessage first = new CodeResultMessage(
                submission.getId(), "ok", "ok", "", "ACCEPTED", 42L, null, 3, 3, null
        );
        producerService.sendCodeResult(first);

        awaitUntil(() -> submissionRepository.findById(createdSubmissionId)
                .map(s -> s.getStatus() == SubmissionStatus.ACCEPTED)
                .orElse(false), Duration.ofSeconds(10));

        CodeResultMessage duplicate = new CodeResultMessage(
                submission.getId(), "bad", "bad", "", "WRONG_ANSWER", 99L, "duplicate", 0, 3, null
        );
        producerService.sendCodeResult(duplicate);

        awaitUntil(() -> {
            QueueInformation info = rabbitAdmin.getQueueInfo(RabbitMQConfig.CODE_RESULT_QUEUE);
            return info != null && info.getMessageCount() == 0;
        }, Duration.ofSeconds(10));
        Thread.sleep(300);

        Submission reloaded = submissionRepository.findById(createdSubmissionId).orElseThrow();
        assertEquals(SubmissionStatus.ACCEPTED, reloaded.getStatus());
        assertEquals("ok", reloaded.getOutput());
        assertEquals(42L, reloaded.getExecutionTime());
        assertEquals(3, reloaded.getPassedCount());
        assertEquals(3, reloaded.getTotalCount());
        assertNull(reloaded.getErrorDetails());

        User reloadedUser = userRepository.findById(createdUserId).orElseThrow();
        assertEquals(1, reloadedUser.getStreakCount());
    }

    private static void awaitUntil(Check condition, Duration timeout) throws InterruptedException {
        Instant deadline = Instant.now().plus(timeout);
        while (Instant.now().isBefore(deadline)) {
            if (condition.check()) {
                return;
            }
            Thread.sleep(100);
        }
        fail("Condition not met within " + timeout);
    }

    @FunctionalInterface
    private interface Check {
        boolean check();
    }
}
