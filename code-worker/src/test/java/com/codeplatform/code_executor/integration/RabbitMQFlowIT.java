package com.codeplatform.code_executor.integration;

import com.codeplatform.code_executor.config.RabbitMQConfig;
import com.codeplatform.code_executor.dto.CodeResultMessage;
import com.codeplatform.code_executor.dto.CodeSubmissionMessage;
import com.codeplatform.code_executor.service.RabbitMQProducerService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.core.QueueInformation;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitAdmin;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.*;

@Tag("integration")
@SpringBootTest(properties = {
        "spring.rabbitmq.listener.simple.retry.enabled=true",
        "spring.rabbitmq.listener.simple.retry.max-retries=2",
        "spring.rabbitmq.listener.simple.retry.initial-interval=150ms",
        "spring.rabbitmq.listener.simple.retry.multiplier=1.0",
        "spring.rabbitmq.listener.simple.default-requeue-rejected=false",
        "worker.pool.size=1"
})
class RabbitMQFlowIT {

    @Autowired
    private RabbitMQProducerService producerService;

    @Autowired
    private RabbitTemplate rabbitTemplate;

    @Autowired
    private ConnectionFactory connectionFactory;

    private RabbitAdmin rabbitAdmin;

    @BeforeEach
    void setUp() {
        rabbitAdmin = new RabbitAdmin(connectionFactory);
        rabbitAdmin.purgeQueue(RabbitMQConfig.CODE_SUBMISSION_QUEUE, false);
        rabbitAdmin.purgeQueue(RabbitMQConfig.CODE_SUBMISSION_DLQ, false);
        rabbitAdmin.purgeQueue(RabbitMQConfig.CODE_RESULT_QUEUE, false);
    }

    @Test
    void manualAck_publishesResultAndLeavesSubmissionQueueAndDlqEmpty() {
        CodeSubmissionMessage submission = new CodeSubmissionMessage(
                90001L, "unsupported_lang", "x", null, 1L
        );
        producerService.sendCodeSubmission(submission);

        Object received = rabbitTemplate.receiveAndConvert(RabbitMQConfig.CODE_RESULT_QUEUE, 5000);
        assertInstanceOf(CodeResultMessage.class, received);
        CodeResultMessage result = (CodeResultMessage) received;
        assertEquals(90001L, result.getSubmissionId());
        assertEquals("COMPILE_ERROR", result.getStatus());

        QueueInformation submissionQueue = rabbitAdmin.getQueueInfo(RabbitMQConfig.CODE_SUBMISSION_QUEUE);
        QueueInformation dlq = rabbitAdmin.getQueueInfo(RabbitMQConfig.CODE_SUBMISSION_DLQ);
        assertNotNull(submissionQueue);
        assertNotNull(dlq);
        assertEquals(0, submissionQueue.getMessageCount());
        assertEquals(0, dlq.getMessageCount());
    }

    @Test
    void retryExhausted_deadLettersPoisonMessageToSubmissionDlq() {
        MessageProperties props = new MessageProperties();
        props.setContentType(MessageProperties.CONTENT_TYPE_JSON);
        props.setHeader("__TypeId__", CodeSubmissionMessage.class.getName());
        Message poison = new Message("null".getBytes(StandardCharsets.UTF_8), props);

        long startMs = System.currentTimeMillis();
        rabbitTemplate.send(
                RabbitMQConfig.CODE_EXCHANGE,
                RabbitMQConfig.CODE_SUBMISSION_ROUTING_KEY,
                poison
        );

        Message deadLettered = rabbitTemplate.receive(RabbitMQConfig.CODE_SUBMISSION_DLQ, 5000);
        long elapsedMs = System.currentTimeMillis() - startMs;

        assertNotNull(deadLettered, "Poison message should route to DLQ after retries");
        assertEquals("null", new String(deadLettered.getBody(), StandardCharsets.UTF_8));
        assertTrue(deadLettered.getMessageProperties().getHeaders().containsKey("x-death"),
                "Expected RabbitMQ x-death header from DLX routing");
        assertTrue(elapsedMs >= 250L,
                "Expected retry backoff across 2 retries (>=250ms), actual=" + elapsedMs + "ms");
    }
}
