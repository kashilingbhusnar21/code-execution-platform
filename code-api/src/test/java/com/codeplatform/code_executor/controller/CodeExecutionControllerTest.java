package com.codeplatform.code_executor.controller;

import com.codeplatform.code_executor.dto.CodeSubmissionMessage;
import com.codeplatform.code_executor.dto.RunResponse;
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
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CodeExecutionControllerTest {

    @Mock
    private CodeExecutionService codeExecutionService;
    @Mock
    private S3Service s3Service;
    @Mock
    private RabbitMQProducerService rabbitMQProducerService;
    @Mock
    private SubmissionRepository submissionRepository;
    @Mock
    private ProblemRepository problemRepository;
    @Mock
    private TestCaseRepository testCaseRepository;
    @Mock
    private SseEmitterService sseEmitterService;
    @Mock
    private HttpServletRequest httpRequest;
    @Spy
    private CodeRateLimiter codeRateLimiter = new CodeRateLimiter();

    @InjectMocks
    private CodeExecutionController controller;

    @Test
    void executeCode_queuesPendingSubmissionAndPublishesRunMessage() {
        CodeRequest request = new CodeRequest();
        request.setCode("print('hi')");
        request.setLanguage("Python");
        request.setInput("42");

        when(httpRequest.getAttribute("userId")).thenReturn(7L);
        when(s3Service.uploadCode(request.getCode(), 7L, "Python")).thenReturn("submissions/7/main.py");
        when(submissionRepository.save(any(Submission.class))).thenAnswer(inv -> {
            Submission s = inv.getArgument(0);
            s.setId(101L);
            return s;
        });

        ResponseEntity<RunResponse> response = controller.executeCode(request, httpRequest);

        assertEquals(200, response.getStatusCode().value());
        assertNotNull(response.getBody());
        assertEquals("PENDING", response.getBody().getStatus());
        assertEquals(101L, response.getBody().getSubmissionId());

        ArgumentCaptor<Submission> subCaptor = ArgumentCaptor.forClass(Submission.class);
        verify(submissionRepository).save(subCaptor.capture());
        assertEquals(SubmissionStatus.PENDING, subCaptor.getValue().getStatus());
        assertEquals("python", subCaptor.getValue().getLanguage());

        ArgumentCaptor<CodeSubmissionMessage> msgCaptor = ArgumentCaptor.forClass(CodeSubmissionMessage.class);
        verify(rabbitMQProducerService).sendCodeSubmission(msgCaptor.capture());
        CodeSubmissionMessage published = msgCaptor.getValue();
        assertEquals(101L, published.getSubmissionId());
        assertEquals("RUN", published.getMode());
        assertEquals("Python", published.getLanguage());
        assertEquals("42", published.getInput());
        assertEquals(7L, published.getUserId());
    }

    @Test
    void submitCode_queuesPendingSubmissionAndPublishesSubmitMessageWithTestCases() {
        CodeRequest request = new CodeRequest();
        request.setCode("class Solution {}");
        request.setLanguage("Java");
        request.setProblemId(5L);

        Problem problem = new Problem();
        problem.setId(5L);
        problem.setTitle("Two Sum");

        TestCase tc = new TestCase(problem, "2 7", "0 1", true, false);
        tc.setId(11L);

        when(httpRequest.getAttribute("userId")).thenReturn(7L);
        when(problemRepository.findById(5L)).thenReturn(Optional.of(problem));
        when(testCaseRepository.findByProblem(problem)).thenReturn(List.of(tc));
        when(s3Service.uploadCode(request.getCode(), 7L, "Java")).thenReturn("submissions/7/Main.java");
        when(submissionRepository.save(any(Submission.class))).thenAnswer(inv -> {
            Submission s = inv.getArgument(0);
            s.setId(202L);
            return s;
        });

        ResponseEntity<RunResponse> response = controller.submitCode(request, httpRequest);

        assertEquals(200, response.getStatusCode().value());
        assertNotNull(response.getBody());
        assertEquals("PENDING", response.getBody().getStatus());
        assertEquals(202L, response.getBody().getSubmissionId());

        ArgumentCaptor<Submission> subCaptor = ArgumentCaptor.forClass(Submission.class);
        verify(submissionRepository).save(subCaptor.capture());
        assertEquals(SubmissionStatus.PENDING, subCaptor.getValue().getStatus());
        assertEquals(1, subCaptor.getValue().getTotalCount());
        assertEquals(0, subCaptor.getValue().getPassedCount());

        ArgumentCaptor<CodeSubmissionMessage> msgCaptor = ArgumentCaptor.forClass(CodeSubmissionMessage.class);
        verify(rabbitMQProducerService).sendCodeSubmission(msgCaptor.capture());
        CodeSubmissionMessage published = msgCaptor.getValue();
        assertEquals(202L, published.getSubmissionId());
        assertEquals("SUBMIT", published.getMode());
        assertEquals("Two Sum", published.getProblemTitle());
        assertEquals(1, published.getTestCases().size());
        assertEquals(11L, published.getTestCases().get(0).getId());
    }

    @Test
    void executeCode_whenPublishFails_marksSubmissionErrorAndReturns503() {
        CodeRequest request = new CodeRequest();
        request.setCode("print('hi')");
        request.setLanguage("python");

        when(httpRequest.getAttribute("userId")).thenReturn(7L);
        when(s3Service.uploadCode(any(), any(), any())).thenReturn(null);
        when(submissionRepository.save(any(Submission.class))).thenAnswer(inv -> {
            Submission s = inv.getArgument(0);
            if (s.getId() == null) {
                s.setId(303L);
            }
            return s;
        });
        doThrow(new RuntimeException("RabbitMQ down"))
                .when(rabbitMQProducerService).sendCodeSubmission(any(CodeSubmissionMessage.class));

        ResponseEntity<RunResponse> response = controller.executeCode(request, httpRequest);

        assertEquals(503, response.getStatusCode().value());
        ArgumentCaptor<Submission> subCaptor = ArgumentCaptor.forClass(Submission.class);
        verify(submissionRepository, times(2)).save(subCaptor.capture());
        assertEquals(SubmissionStatus.ERROR, subCaptor.getAllValues().get(1).getStatus());
        assertNotNull(subCaptor.getAllValues().get(1).getErrorDetails());
    }
}
