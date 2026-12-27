package com.codeplatform.code_executor.pattern.repository;

import com.codeplatform.code_executor.pattern.entity.ProblemPattern;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProblemPatternRepository extends JpaRepository<ProblemPattern, Long> {

    @Query("SELECT pp FROM ProblemPattern pp JOIN FETCH pp.problem p JOIN FETCH pp.pattern pat ORDER BY pat.displayOrder ASC, pp.sortOrder ASC")
    List<ProblemPattern> findAllWithProblemAndPattern();

    @Query("SELECT pp FROM ProblemPattern pp JOIN FETCH pp.problem p JOIN FETCH pp.pattern pat WHERE pat.slug = :slug ORDER BY pp.sortOrder ASC, p.title ASC")
    List<ProblemPattern> findByPatternSlugOrderBySortOrderAsc(@Param("slug") String slug);

    Optional<ProblemPattern> findByProblemIdAndPatternId(Long problemId, Long patternId);
}
