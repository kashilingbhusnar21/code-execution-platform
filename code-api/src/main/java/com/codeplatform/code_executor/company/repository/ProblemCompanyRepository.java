package com.codeplatform.code_executor.company.repository;

import com.codeplatform.code_executor.company.entity.ProblemCompany;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProblemCompanyRepository extends JpaRepository<ProblemCompany, Long> {

    @Query("SELECT pc FROM ProblemCompany pc JOIN FETCH pc.problem p JOIN FETCH pc.company c")
    List<ProblemCompany> findAllWithProblemAndCompany();

    @Query("SELECT pc FROM ProblemCompany pc JOIN FETCH pc.problem p JOIN FETCH pc.company c WHERE c.slug = :slug ORDER BY pc.frequency DESC, p.title ASC")
    List<ProblemCompany> findByCompanySlugOrderByFrequencyDesc(@Param("slug") String slug);

    Optional<ProblemCompany> findByProblemIdAndCompanyId(Long problemId, Long companyId);
}
