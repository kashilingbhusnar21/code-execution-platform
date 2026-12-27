package com.codeplatform.code_executor.security;

import org.springframework.stereotype.Component;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory brute-force and abuse guard for auth endpoints (login lockout, reset OTP throttle, register throttle).
 */
@Component
public class AuthRateLimiter {

    public static final int LOGIN_MAX_FAILURES = 5;
    public static final long LOGIN_WINDOW_MS = 15 * 60_000L;

    public static final int RESET_MAX_REQUESTS = 3;
    public static final long RESET_WINDOW_MS = 15 * 60_000L;

    public static final int REGISTER_MAX_REQUESTS = 10;
    public static final long REGISTER_WINDOW_MS = 15 * 60_000L;

    private static final int CLEANUP_THRESHOLD = 1_000;

    private final ConcurrentHashMap<String, Deque<Long>> buckets = new ConcurrentHashMap<>();

    public record Decision(boolean allowed, long retryAfterSeconds) {
        static final Decision ALLOW = new Decision(true, 0);
    }

    public Decision checkLoginAllowed(String emailKey) {
        return peek("login_fail:" + emailKey, LOGIN_MAX_FAILURES, LOGIN_WINDOW_MS, System.currentTimeMillis());
    }

    public void recordLoginFailure(String emailKey) {
        record("login_fail:" + emailKey, LOGIN_WINDOW_MS, System.currentTimeMillis());
    }

    public void clearLoginFailures(String emailKey) {
        buckets.remove("login_fail:" + emailKey);
    }

    public Decision tryAcquireResetRequest(String emailKey) {
        return tryAcquire("reset:" + emailKey, RESET_MAX_REQUESTS, RESET_WINDOW_MS, System.currentTimeMillis());
    }

    public Decision tryAcquireSignupOtp(String emailKey) {
        return tryAcquire("signup_otp:" + emailKey, RESET_MAX_REQUESTS, RESET_WINDOW_MS, System.currentTimeMillis());
    }

    public Decision tryAcquireRegister(String clientIp) {
        return tryAcquire("register:" + (clientIp != null ? clientIp : "unknown"),
                REGISTER_MAX_REQUESTS, REGISTER_WINDOW_MS, System.currentTimeMillis());
    }

    Decision peek(String key, int max, long windowMs, long nowMs) {
        Deque<Long> dq = buckets.get(key);
        if (dq == null) return Decision.ALLOW;
        synchronized (dq) {
            prune(dq, nowMs - windowMs);
            if (dq.size() >= max) {
                long waitMs = Math.max(1_000L, (dq.peekFirst() + windowMs) - nowMs);
                return new Decision(false, Math.max(1L, (long) Math.ceil(waitMs / 1000.0)));
            }
            return Decision.ALLOW;
        }
    }

    void record(String key, long windowMs, long nowMs) {
        maybeCleanup(nowMs, windowMs);
        Deque<Long> dq = buckets.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (dq) {
            prune(dq, nowMs - windowMs);
            dq.addLast(nowMs);
        }
    }

    Decision tryAcquire(String key, int max, long windowMs, long nowMs) {
        maybeCleanup(nowMs, windowMs);
        Deque<Long> dq = buckets.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (dq) {
            prune(dq, nowMs - windowMs);
            if (dq.size() >= max) {
                long waitMs = Math.max(1_000L, (dq.peekFirst() + windowMs) - nowMs);
                return new Decision(false, Math.max(1L, (long) Math.ceil(waitMs / 1000.0)));
            }
            dq.addLast(nowMs);
            return Decision.ALLOW;
        }
    }

    private void prune(Deque<Long> dq, long cutoff) {
        while (!dq.isEmpty() && dq.peekFirst() <= cutoff) {
            dq.pollFirst();
        }
    }

    private void maybeCleanup(long nowMs, long windowMs) {
        if (buckets.size() <= CLEANUP_THRESHOLD) return;
        long cutoff = nowMs - windowMs;
        buckets.entrySet().removeIf(e -> {
            Deque<Long> dq = e.getValue();
            synchronized (dq) {
                prune(dq, cutoff);
                return dq.isEmpty();
            }
        });
    }
}
