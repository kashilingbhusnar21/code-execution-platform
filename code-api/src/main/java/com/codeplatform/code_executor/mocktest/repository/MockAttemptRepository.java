package com.codeplatform.code_executor.mocktest.repository;

import com.codeplatform.code_executor.mocktest.entity.MockAttempt;
import com.codeplatform.code_executor.mocktest.entity.MockAttempt.AttemptStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface MockAttemptRepository extends JpaRepository<MockAttempt, Long> {
    List<MockAttempt> findByMockTestIdAndUserIdOrderByStartedAtDesc(Long mockTestId, Long userId);
    List<MockAttempt> findByUserIdOrderByStartedAtDesc(Long userId);
    Optional<MockAttempt> findByIdAndUserId(Long id, Long userId);
    boolean existsByMockTestIdAndUserIdAndStatusIn(Long mockTestId, Long userId, Collection<AttemptStatus> statuses);
    List<MockAttempt> findByMockTestIdAndCountsForLeaderboardTrueAndStatusIn(Long mockTestId, Collection<AttemptStatus> statuses);
    void deleteByUserId(Long userId);
}
