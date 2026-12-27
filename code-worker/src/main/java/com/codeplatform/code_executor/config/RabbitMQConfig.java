package com.codeplatform.code_executor.config;

import com.codeplatform.code_executor.dto.CodeResultMessage;
import com.codeplatform.code_executor.dto.CodeSubmissionMessage;
import com.codeplatform.code_executor.service.RabbitMQProducerService;
import com.rabbitmq.client.Channel;
import org.aopalliance.aop.Advice;
import org.aopalliance.intercept.MethodInterceptor;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.core.*;
import org.springframework.amqp.rabbit.config.SimpleRabbitListenerContainerFactory;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.rabbit.retry.MessageRecoverer;
import org.springframework.amqp.support.converter.DefaultJackson2JavaTypeMapper;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.boot.amqp.autoconfigure.SimpleRabbitListenerContainerFactoryConfigurer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String CODE_SUBMISSION_QUEUE = "code.submission.queue";
    public static final String CODE_SUBMISSION_DLQ = "code.submission.dlq";
    public static final String CODE_SUBMISSION_DLX = "code.submission.dlx";
    public static final String CODE_RESULT_QUEUE = "code.result.queue";
    public static final String CODE_RESULT_DLQ = "code.result.dlq";
    public static final String CODE_RESULT_DLX = "code.result.dlx";
    public static final String CODE_EXCHANGE = "code.exchange";
    public static final String CODE_SUBMISSION_ROUTING_KEY = "code.submission";
    public static final String CODE_RESULT_ROUTING_KEY = "code.result";

    @Bean
    public DirectExchange codeSubmissionDlx() {
        return new DirectExchange(CODE_SUBMISSION_DLX, true, false);
    }

    @Bean
    public Queue codeSubmissionDlq() {
        return QueueBuilder.durable(CODE_SUBMISSION_DLQ).build();
    }

    @Bean
    public Binding codeSubmissionDlqBinding() {
        return BindingBuilder.bind(codeSubmissionDlq())
                .to(codeSubmissionDlx())
                .with(CODE_SUBMISSION_QUEUE);
    }

    @Bean
    public Queue codeSubmissionQueue() {
        return QueueBuilder.durable(CODE_SUBMISSION_QUEUE)
                .withArgument("x-dead-letter-exchange", CODE_SUBMISSION_DLX)
                .withArgument("x-dead-letter-routing-key", CODE_SUBMISSION_QUEUE)
                .build();
    }

    @Bean
    public DirectExchange codeResultDlx() {
        return new DirectExchange(CODE_RESULT_DLX, true, false);
    }

    @Bean
    public Queue codeResultDlq() {
        return QueueBuilder.durable(CODE_RESULT_DLQ).build();
    }

    @Bean
    public Binding codeResultDlqBinding() {
        return BindingBuilder.bind(codeResultDlq())
                .to(codeResultDlx())
                .with(CODE_RESULT_QUEUE);
    }

    @Bean
    public Queue codeResultQueue() {
        return QueueBuilder.durable(CODE_RESULT_QUEUE)
                .withArgument("x-dead-letter-exchange", CODE_RESULT_DLX)
                .withArgument("x-dead-letter-routing-key", CODE_RESULT_QUEUE)
                .build();
    }

    @Bean
    public TopicExchange codeExchange() {
        return new TopicExchange(CODE_EXCHANGE);
    }

    @Bean
    public Binding codeSubmissionBinding() {
        return BindingBuilder.bind(codeSubmissionQueue())
                .to(codeExchange())
                .with(CODE_SUBMISSION_ROUTING_KEY);
    }

    @Bean
    public Binding codeResultBinding() {
        return BindingBuilder.bind(codeResultQueue())
                .to(codeExchange())
                .with(CODE_RESULT_ROUTING_KEY);
    }

    @Bean
    public MessageConverter jackson2JsonMessageConverter() {
        Jackson2JsonMessageConverter converter = new Jackson2JsonMessageConverter();
        DefaultJackson2JavaTypeMapper typeMapper = new DefaultJackson2JavaTypeMapper();
        typeMapper.setTrustedPackages("com.codeplatform.code_executor.dto", "java.util", "java.lang");
        converter.setJavaTypeMapper(typeMapper);
        return converter;
    }

    @Bean
    public SimpleRabbitListenerContainerFactory rabbitListenerContainerFactory(
            SimpleRabbitListenerContainerFactoryConfigurer configurer,
            ConnectionFactory connectionFactory) {
        SimpleRabbitListenerContainerFactory factory = new SimpleRabbitListenerContainerFactory();
        configurer.configure(factory, connectionFactory);

        Advice rejectOnExhausted = (MethodInterceptor) invocation -> {
            try {
                return invocation.proceed();
            } catch (AmqpRejectAndDontRequeueException ex) {
                Object[] args = invocation.getArguments();
                if (args.length >= 2 && args[0] instanceof Channel channel && args[1] instanceof Message message) {
                    channel.basicReject(message.getMessageProperties().getDeliveryTag(), false);
                }
                throw ex;
            }
        };

        Advice[] existing = factory.getAdviceChain();
        Advice[] updated = new Advice[(existing == null ? 0 : existing.length) + 1];
        updated[0] = rejectOnExhausted;
        if (existing != null) {
            System.arraycopy(existing, 0, updated, 1, existing.length);
        }
        factory.setAdviceChain(updated);
        return factory;
    }

    @Bean
    public RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory) {
        RabbitTemplate rabbitTemplate = new RabbitTemplate(connectionFactory);
        rabbitTemplate.setMessageConverter(jackson2JsonMessageConverter());
        return rabbitTemplate;
    }

    @Bean
    public MessageRecoverer messageRecoverer(RabbitMQProducerService producerService, MessageConverter messageConverter) {
        return (message, cause) -> {
            try {
                Object converted = messageConverter.fromMessage(message);
                if (converted instanceof CodeSubmissionMessage submission) {
                    CodeResultMessage errorResult = new CodeResultMessage();
                    errorResult.setSubmissionId(submission.getSubmissionId());
                    errorResult.setStatus("ERROR");
                    errorResult.setErrorMessage("Execution failed after retries: " + cause.getMessage());
                    errorResult.setExecutionTimeMs(0L);
                    producerService.sendCodeResult(errorResult);
                }
            } catch (Exception ignored) {
                // Best-effort ERROR verdict before routing to DLQ
            }
            throw new AmqpRejectAndDontRequeueException("Retries exhausted, routing to DLQ", cause);
        };
    }
}
