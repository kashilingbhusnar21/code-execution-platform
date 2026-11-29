package com.codeplatform.code_executor.service;

import com.codeplatform.code_executor.dto.CodeResultMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class SseEmitterService {

    private static final Logger logger = LoggerFactory.getLogger(SseEmitterService.class);
    private static final long SSE_TIMEOUT_MS = 60_000L;

    private final Map<Long, SseEmitter> emitters = new ConcurrentHashMap<>();

    public SseEmitter createEmitter(Long submissionId) {
        SseEmitter emitter = new SseEmitter(SSE_TIMEOUT_MS);
        emitters.put(submissionId, emitter);

        emitter.onCompletion(() -> emitters.remove(submissionId, emitter));
        emitter.onTimeout(() -> {
            emitters.remove(submissionId, emitter);
            emitter.complete();
        });
        emitter.onError(ex -> emitters.remove(submissionId, emitter));

        return emitter;
    }

    public void sendVerdict(Long submissionId, CodeResultMessage result) {
        SseEmitter emitter = emitters.remove(submissionId);
        if (emitter == null) {
            return;
        }
        try {
            emitter.send(SseEmitter.event().name("verdict").data(result));
            emitter.complete();
        } catch (IOException e) {
            logger.warn("Failed to push SSE verdict for submissionId={}: {}", submissionId, e.getMessage());
            emitter.completeWithError(e);
        }
    }
}
