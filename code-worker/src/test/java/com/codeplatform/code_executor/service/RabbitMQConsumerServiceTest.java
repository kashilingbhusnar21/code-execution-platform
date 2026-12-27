package com.codeplatform.code_executor.service;

import com.codeplatform.code_executor.dto.CodeResultMessage;
import com.codeplatform.code_executor.dto.CodeSubmissionMessage;
import com.codeplatform.code_executor.dto.GradingResult;
import com.codeplatform.code_executor.dto.RunResponse;
import com.codeplatform.code_executor.dto.TestCaseItem;
import com.codeplatform.code_executor.entity.SubmissionStatus;
import com.codeplatform.code_executor.executor.CodeExecutor;
import com.codeplatform.code_executor.executor.ExecutorRegistry;
import com.rabbitmq.client.Channel;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RabbitMQConsumerServiceTest {

    @Mock
    private CodeExecutionService codeExecutionService;
    @Mock
    private ContainerManagerService containerManager;
    @Mock
    private RabbitMQProducerService producerService;
    @Mock
    private Channel channel;

    @InjectMocks
    private RabbitMQConsumerService consumer;

    @BeforeEach
    void setUp() {
        CodeExecutor javaExec = mock(CodeExecutor.class);
        CodeExecutor pythonExec = mock(CodeExecutor.class);
        CodeExecutor cppExec = mock(CodeExecutor.class);
        when(javaExec.getLanguage()).thenReturn("java");
        when(pythonExec.getLanguage()).thenReturn("python");
        when(cppExec.getLanguage()).thenReturn("cpp");
        ReflectionTestUtils.setField(
                consumer,
                "executorRegistry",
                new ExecutorRegistry(List.of(javaExec, pythonExec, cppExec))
        );
    }

    @Test
    void handleCodeSubmission_routesSubmitModeToEvaluateSubmissionAndAcks() throws Exception {
        TestCaseItem tc = new TestCaseItem(1L, "1", "1", true, false);
        CodeSubmissionMessage msg = new CodeSubmissionMessage(
                10L, "java", "class Solution {}", null, 1L, 2L, "Two Sum", "SUBMIT", List.of(tc)
        );
        GradingResult grading = new GradingResult(
                SubmissionStatus.ACCEPTED, 1, 1, 15L, null, Collections.emptyList()
        );
        when(codeExecutionService.evaluateSubmission(
                msg.getCode(), "java", 1L, "Two Sum", List.of(tc), 10L
        )).thenReturn(grading);

        consumer.handleCodeSubmission(msg, channel, 5L);

        verify(containerManager).ensureContainerRunning("java");
        verify(codeExecutionService).evaluateSubmission(msg.getCode(), "java", 1L, "Two Sum", List.of(tc), 10L);
        verify(codeExecutionService, never()).executeCodeOnly(any(), any(), any(), any(), any());

        ArgumentCaptor<CodeResultMessage> captor = ArgumentCaptor.forClass(CodeResultMessage.class);
        verify(producerService).sendCodeResult(captor.capture());
        assertEquals(10L, captor.getValue().getSubmissionId());
        assertEquals("ACCEPTED", captor.getValue().getStatus());
        assertEquals(1, captor.getValue().getPassedCount());
        verify(channel).basicAck(5L, false);
    }

    @Test
    void handleCodeSubmission_routesRunModeToExecuteCodeOnlyAndAcks() throws Exception {
        CodeSubmissionMessage msg = new CodeSubmissionMessage(11L, "  Python ", "print(1)", "in", 2L);
        when(codeExecutionService.executeCodeOnly("print(1)", "  Python ", 2L, "in", null))
                .thenReturn(new RunResponse("1", "1", "", "SUCCESS", 12L));

        consumer.handleCodeSubmission(msg, channel, 6L);

        verify(containerManager).ensureContainerRunning("  Python ");
        verify(codeExecutionService).executeCodeOnly("print(1)", "  Python ", 2L, "in", null);
        verify(codeExecutionService, never()).evaluateSubmission(any(), any(), any(), any(), any(), any());

        ArgumentCaptor<CodeResultMessage> captor = ArgumentCaptor.forClass(CodeResultMessage.class);
        verify(producerService).sendCodeResult(captor.capture());
        assertEquals("SUCCESS", captor.getValue().getStatus());
        assertEquals("1", captor.getValue().getStdout());
        verify(channel).basicAck(6L, false);
    }

    @Test
    void handleCodeSubmission_rejectsUnsupportedLanguageWithCompileErrorAndAcks() throws Exception {
        CodeSubmissionMessage msg = new CodeSubmissionMessage(12L, "ruby", "puts 1", null, 3L);

        consumer.handleCodeSubmission(msg, channel, 7L);

        verifyNoInteractions(containerManager, codeExecutionService);
        ArgumentCaptor<CodeResultMessage> captor = ArgumentCaptor.forClass(CodeResultMessage.class);
        verify(producerService).sendCodeResult(captor.capture());
        assertEquals(12L, captor.getValue().getSubmissionId());
        assertEquals("COMPILE_ERROR", captor.getValue().getStatus());
        assertTrue(captor.getValue().getErrorMessage().contains("ruby"));
        verify(channel).basicAck(7L, false);
    }

    @Test
    void handleCodeSubmission_whenExecutionThrows_rethrowsWithoutAck() throws Exception {
        CodeSubmissionMessage msg = new CodeSubmissionMessage(13L, "cpp", "int main(){}", null, 4L);
        when(codeExecutionService.executeCodeOnly("int main(){}", "cpp", 4L, null, null))
                .thenThrow(new IllegalStateException("boom"));

        assertThrows(RuntimeException.class, () -> consumer.handleCodeSubmission(msg, channel, 8L));

        verify(producerService, never()).sendCodeResult(any());
        verify(channel, never()).basicAck(anyLong(), anyBoolean());
    }
}
