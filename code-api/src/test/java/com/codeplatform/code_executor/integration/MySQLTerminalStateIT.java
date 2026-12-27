package com.codeplatform.code_executor.integration;

import com.codeplatform.code_executor.dto.CodeResultMessage;
import com.codeplatform.code_executor.entity.Submission;
import com.codeplatform.code_executor.entity.SubmissionStatus;
import com.codeplatform.code_executor.repository.SubmissionRepository;
import com.codeplatform.code_executor.service.RabbitMQResultConsumerService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.orm.ObjectOptimisticLockingFailureException;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@Tag("integration")
@SpringBootTest(properties = "spring.rabbitmq.listener.simple.auto-startup=false")
class MySQLTerminalStateIT {

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private RabbitMQResultConsumerService resultConsumer;

    private final List<Long> createdIds = new ArrayList<>();

    @AfterEach
    void tearDown() {
        submissionRepository.deleteAllById(createdIds);
        createdIds.clear();
    }

    @Test
    void terminalStates_cannotBeOverwrittenBySubsequentResults() {
        List<SubmissionStatus> terminalStatuses = List.of(
                SubmissionStatus.ACCEPTED,
                SubmissionStatus.WRONG_ANSWER,
                SubmissionStatus.COMPILE_ERROR,
                SubmissionStatus.TIME_LIMIT_EXCEEDED,
                SubmissionStatus.RUNTIME_ERROR,
                SubmissionStatus.SUCCESS,
                SubmissionStatus.ERROR
        );

        for (SubmissionStatus terminal : terminalStatuses) {
            Submission saved = submissionRepository.saveAndFlush(
                    new Submission(1L, "java", "test/Main.java", "final", terminal, 25L)
            );
            createdIds.add(saved.getId());

            String conflicting = terminal == SubmissionStatus.WRONG_ANSWER ? "ACCEPTED" : "WRONG_ANSWER";
            CodeResultMessage lateResult = new CodeResultMessage(
                    saved.getId(), "stale", "stale", "", conflicting, 999L, "late overwrite"
            );
            resultConsumer.handleCodeResult(lateResult);

            Submission reloaded = submissionRepository.findById(saved.getId()).orElseThrow();
            assertEquals(terminal, reloaded.getStatus(), "Terminal status must not change");
            assertEquals("final", reloaded.getOutput());
            assertEquals(25L, reloaded.getExecutionTime());
        }
    }

    @Test
    void optimisticLocking_rejectsStaleConcurrentUpdateOnMySQL() {
        Submission saved = submissionRepository.saveAndFlush(
                new Submission(1L, "python", "test/main.py", null, SubmissionStatus.PENDING, null)
        );
        createdIds.add(saved.getId());

        Submission copyA = submissionRepository.findById(saved.getId()).orElseThrow();
        Submission copyB = submissionRepository.findById(saved.getId()).orElseThrow();

        copyA.setStatus(SubmissionStatus.ACCEPTED);
        copyA.setOutput("winner");
        submissionRepository.saveAndFlush(copyA);

        copyB.setStatus(SubmissionStatus.WRONG_ANSWER);
        copyB.setOutput("stale");
        assertThrows(ObjectOptimisticLockingFailureException.class, () -> submissionRepository.saveAndFlush(copyB));

        Submission reloaded = submissionRepository.findById(saved.getId()).orElseThrow();
        assertEquals(SubmissionStatus.ACCEPTED, reloaded.getStatus());
        assertEquals("winner", reloaded.getOutput());
    }
}
