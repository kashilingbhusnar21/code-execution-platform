package com.codeplatform.code_executor.security;

import org.springframework.stereotype.Component;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Lightweight dependency-free sliding-window rate limiter for code execution endpoints.
 * Prevents a single user from flooding the RabbitMQ queue or warm Docker worker pool.
 */
@Component
public class CodeRateLimiter {

    public static final int RUN_MAX_PER_MINUTE = 10;
    public static final long RUN_MIN_INTERVAL_MS = 2_000L;

    public static final int SUBMIT_MAX_PER_MINUTE = 8;
    public static final long SUBMIT_MIN_INTERVAL_MS = 3_000L;

    private static final long WINDOW_MS = 60_000L;
    private static final int CLEANUP_THRESHOLD = 1_000;

    private final ConcurrentHashMap<String, Deque<Long>> buckets = new ConcurrentHashMap<>();

    public record RateLimitResult(boolean allowed, long retryAfterSeconds) {
        static final RateLimitResult ALLOWED = new RateLimitResult(true, 0);
    }

    public RateLimitResult tryAcquireRun(Long userId) {
        return tryAcquire("run:" + userId, RUN_MAX_PER_MINUTE, RUN_MIN_INTERVAL_MS, System.currentTimeMillis());
    }

    public RateLimitResult tryAcquireSubmit(Long userId) {
        return tryAcquire("submit:" + userId, SUBMIT_MAX_PER_MINUTE, SUBMIT_MIN_INTERVAL_MS, System.currentTimeMillis());
    }

    RateLimitResult tryAcquire(String key, int maxPerWindow, long minIntervalMs, long nowMs) {
        if (buckets.size() > CLEANUP_THRESHOLD) {
            cleanupExpired(nowMs);
        }

        Deque<Long> timestamps = buckets.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (timestamps) {
            long cutoff = nowMs - WINDOW_MS;
            while (!timestamps.isEmpty() && timestamps.peekFirst() <= cutoff) {
                timestamps.pollFirst();
            }

            if (!timestamps.isEmpty() && minIntervalMs > 0) {
                long elapsed = nowMs - timestamps.peekLast();
                if (elapsed < minIntervalMs) {
                    long retrySec = Math.max(1L, (long) Math.ceil((minIntervalMs - elapsed) / 1000.0));
                    return new RateLimitResult(false, retrySec);
                }
            }

            if (timestamps.size() >= maxPerWindow) {
                long oldest = timestamps.peekFirst();
                long waitMs = Math.max(1_000L, (oldest + WINDOW_MS) - nowMs);
                long retrySec = Math.max(1L, (long) Math.ceil(waitMs / 1000.0));
                return new RateLimitResult(false, retrySec);
            }

            timestamps.addLast(nowMs);
            return RateLimitResult.ALLOWED;
        }
    }

    private void cleanupExpired(long nowMs) {
        long cutoff = nowMs - WINDOW_MS;
        buckets.entrySet().removeIf(entry -> {
            Deque<Long> dq = entry.getValue();
            synchronized (dq) {
                while (!dq.isEmpty() && dq.peekFirst() <= cutoff) {
                    dq.pollFirst();
                }
                return dq.isEmpty();
            }
        });
    }
}
