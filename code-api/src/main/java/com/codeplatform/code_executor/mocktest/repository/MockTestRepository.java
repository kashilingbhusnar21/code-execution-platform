package com.codeplatform.code_executor.mocktest.repository;

import com.codeplatform.code_executor.mocktest.entity.MockTest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MockTestRepository extends JpaRepository<MockTest, Long> {
    Optional<MockTest> findBySlug(String slug);
    List<MockTest> findByPublishedTrueOrderByDisplayOrderAsc();
}
