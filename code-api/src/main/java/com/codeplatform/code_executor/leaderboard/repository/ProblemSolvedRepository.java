package com.codeplatform.code_executor.leaderboard.repository;

import com.codeplatform.code_executor.leaderboard.entity.ProblemSolved;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ProblemSolvedRepository extends JpaRepository<ProblemSolved, Long> {
    boolean existsByUserIdAndProblemId(Long userId, Long problemId);
    Optional<ProblemSolved> findByUserIdAndProblemId(Long userId, Long problemId);
    List<ProblemSolved> findBySolvedAtGreaterThanEqualAndSolvedAtLessThan(LocalDateTime start, LocalDateTime end);
    void deleteByUserId(Long userId);
}
