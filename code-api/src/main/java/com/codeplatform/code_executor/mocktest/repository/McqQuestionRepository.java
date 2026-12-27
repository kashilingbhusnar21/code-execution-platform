package com.codeplatform.code_executor.mocktest.repository;

import com.codeplatform.code_executor.mocktest.entity.McqQuestion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface McqQuestionRepository extends JpaRepository<McqQuestion, Long> {
    Optional<McqQuestion> findByCode(String code);
    List<McqQuestion> findByCodeIn(Collection<String> codes);
}
