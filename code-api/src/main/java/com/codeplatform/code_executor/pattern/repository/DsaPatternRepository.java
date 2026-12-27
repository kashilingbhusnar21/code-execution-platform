package com.codeplatform.code_executor.pattern.repository;

import com.codeplatform.code_executor.pattern.entity.DsaPattern;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DsaPatternRepository extends JpaRepository<DsaPattern, Long> {
    Optional<DsaPattern> findBySlug(String slug);
    List<DsaPattern> findAllByOrderByDisplayOrderAscNameAsc();
}
