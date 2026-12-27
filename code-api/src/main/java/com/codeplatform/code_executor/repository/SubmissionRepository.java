package com.codeplatform.code_executor.repository;

import com.codeplatform.code_executor.entity.Submission;
import com.codeplatform.code_executor.entity.SubmissionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface SubmissionRepository extends JpaRepository<Submission, Long> {

    List<Submission> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<Submission> findByUserIdAndProblemIdOrderByCreatedAtDesc(Long userId, Long problemId);

    Optional<Submission> findByIdAndUserId(Long id, Long userId);

    long countByUserIdAndProblemIdAndIdNot(Long userId, Long problemId, Long excludeId);

    long countByUserIdAndProblemIdAndTotalCountIsNotNullAndIdLessThan(Long userId, Long problemId, Long submissionId);

    List<Submission> findByProblemIdIsNotNullAndStatusOrderByCreatedAtAsc(SubmissionStatus status);

    List<Submission> findByUserIdAndProblemIdInAndCreatedAtBetween(
            Long userId, Collection<Long> problemIds, LocalDateTime start, LocalDateTime end);

    @Query("SELECT DISTINCT s.problemId FROM Submission s WHERE s.userId = :userId AND s.status = com.codeplatform.code_executor.entity.SubmissionStatus.ACCEPTED AND s.problemId IS NOT NULL")
    List<Long> findSolvedProblemIdsByUserId(@Param("userId") Long userId);

    void deleteByUserId(Long userId);
}
