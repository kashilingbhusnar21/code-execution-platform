package com.codeplatform.code_executor.company.config;

import com.codeplatform.code_executor.company.entity.Company;
import com.codeplatform.code_executor.company.entity.ProblemCompany;
import com.codeplatform.code_executor.company.repository.CompanyRepository;
import com.codeplatform.code_executor.company.repository.ProblemCompanyRepository;
import com.codeplatform.code_executor.entity.Problem;
import com.codeplatform.code_executor.repository.ProblemRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Component
public class CompanyDataSeeder {

    private static final Logger logger = LoggerFactory.getLogger(CompanyDataSeeder.class);

    @Autowired
    private CompanyRepository companyRepository;

    @Autowired
    private ProblemCompanyRepository problemCompanyRepository;

    @Autowired
    private ProblemRepository problemRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Transactional
    public void seedAll() {
        ClassPathResource resource = new ClassPathResource("companies/company-mappings.json");
        if (!resource.exists()) {
            logger.warn("companies/company-mappings.json not found; skipping company seeding.");
            return;
        }

        try (InputStream is = resource.getInputStream()) {
            List<CompanySeedEntry> entries = objectMapper.readValue(is, new TypeReference<>() {});
            Map<String, Problem> problemsByTitle = problemRepository.findAll().stream()
                    .collect(Collectors.toMap(Problem::getTitle, p -> p, (a, b) -> a));

            int companyCount = 0;
            int linkCount = 0;
            for (CompanySeedEntry entry : entries) {
                Company company = companyRepository.findBySlug(entry.slug()).orElseGet(Company::new);
                company.setName(entry.name());
                company.setSlug(entry.slug());
                company.setCategory(Company.Category.valueOf(entry.category()));
                company.setDisplayOrder(entry.displayOrder() != null ? entry.displayOrder() : 0);
                company = companyRepository.save(company);
                companyCount++;

                if (entry.problems() == null) continue;
                for (ProblemFreq freq : entry.problems()) {
                    Problem problem = problemsByTitle.get(freq.title());
                    if (problem == null) {
                        logger.debug("Company '{}' references missing problem title '{}'", entry.name(), freq.title());
                        continue;
                    }
                    Optional<ProblemCompany> existing = problemCompanyRepository.findByProblemIdAndCompanyId(problem.getId(), company.getId());
                    double f = freq.frequency() != null ? freq.frequency() : 0.0;
                    if (existing.isPresent()) {
                        ProblemCompany pc = existing.get();
                        if (!Double.valueOf(f).equals(pc.getFrequency())) {
                            pc.setFrequency(f);
                            problemCompanyRepository.save(pc);
                        }
                    } else {
                        ProblemCompany pc = new ProblemCompany();
                        pc.setCompany(company);
                        pc.setProblem(problem);
                        pc.setFrequency(f);
                        problemCompanyRepository.save(pc);
                        linkCount++;
                    }
                }
            }
            logger.info("Company seeding complete: {} companies synced, {} new problem-company links added.", companyCount, linkCount);
        } catch (Exception e) {
            logger.error("Failed to seed company mappings: {}", e.getMessage(), e);
        }
    }

    public record CompanySeedEntry(
            String name,
            String slug,
            String category,
            Integer displayOrder,
            List<ProblemFreq> problems
    ) {}

    public record ProblemFreq(String title, Double frequency) {}
}
