package com.codeplatform.code_executor.feedback.repository;

import com.codeplatform.code_executor.feedback.entity.Feedback;
import com.codeplatform.code_executor.feedback.entity.Feedback.FeedbackType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FeedbackRepository extends JpaRepository<Feedback, Long> {

    List<Feedback> findAllByOrderByCreatedAtDesc();

    List<Feedback> findByTypeOrderByCreatedAtDesc(FeedbackType type);
}
