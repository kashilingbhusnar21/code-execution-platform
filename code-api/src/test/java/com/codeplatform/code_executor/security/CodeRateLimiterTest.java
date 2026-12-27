package com.codeplatform.code_executor.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class CodeRateLimiterTest {

    @Test
    void enforcesBurstAndWindowLimitsPerUser() {
        CodeRateLimiter limiter = new CodeRateLimiter();
        long t = 1_000_000L;

        // First call allowed
        assertTrue(limiter.tryAcquire("run:1", 3, 2_000L, t).allowed());

        // Immediate second call blocked by burst interval
        var burst = limiter.tryAcquire("run:1", 3, 2_000L, t + 500L);
        assertFalse(burst.allowed());
        assertTrue(burst.retryAfterSeconds() >= 1);

        // Other user is unaffected
        assertTrue(limiter.tryAcquire("run:2", 3, 2_000L, t + 500L).allowed());

        // Fill remaining quota for user 1
        assertTrue(limiter.tryAcquire("run:1", 3, 2_000L, t + 3_000L).allowed());
        assertTrue(limiter.tryAcquire("run:1", 3, 2_000L, t + 6_000L).allowed());

        // 4th call within 60s window rejected
        var capped = limiter.tryAcquire("run:1", 3, 2_000L, t + 10_000L);
        assertFalse(capped.allowed());
        assertTrue(capped.retryAfterSeconds() >= 1);

        // Allowed again after 60s window slides past first timestamp
        assertTrue(limiter.tryAcquire("run:1", 3, 2_000L, t + 61_000L).allowed());
    }
}
