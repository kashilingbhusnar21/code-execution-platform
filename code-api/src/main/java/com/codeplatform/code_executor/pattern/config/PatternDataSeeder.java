package com.codeplatform.code_executor.pattern.config;

import com.codeplatform.code_executor.entity.Problem;
import com.codeplatform.code_executor.pattern.entity.DsaPattern;
import com.codeplatform.code_executor.pattern.entity.ProblemPattern;
import com.codeplatform.code_executor.pattern.repository.DsaPatternRepository;
import com.codeplatform.code_executor.pattern.repository.ProblemPatternRepository;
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
public class PatternDataSeeder {

    private static final Logger logger = LoggerFactory.getLogger(PatternDataSeeder.class);

    @Autowired
    private DsaPatternRepository patternRepository;

    @Autowired
    private ProblemPatternRepository problemPatternRepository;

    @Autowired
    private ProblemRepository problemRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Transactional
    public void seedAll() {
        ClassPathResource resource = new ClassPathResource("patterns/pattern-mappings.json");
        if (!resource.exists()) {
            logger.warn("patterns/pattern-mappings.json not found; skipping pattern seeding.");
            return;
        }

        try (InputStream is = resource.getInputStream()) {
            List<PatternSeedEntry> entries = objectMapper.readValue(is, new TypeReference<>() {});
            Map<String, Problem> problemsByTitle = problemRepository.findAll().stream()
                    .collect(Collectors.toMap(Problem::getTitle, p -> p, (a, b) -> a));

            int patternCount = 0;
            int linkCount = 0;
            for (PatternSeedEntry entry : entries) {
                DsaPattern pattern = patternRepository.findBySlug(entry.slug()).orElseGet(DsaPattern::new);
                pattern.setName(entry.name());
                pattern.setSlug(entry.slug());
                pattern.setWeekNumber(entry.week() != null ? entry.week() : 1);
                pattern.setDisplayOrder(entry.displayOrder() != null ? entry.displayOrder() : 0);
                pattern.setCore(entry.core() == null || entry.core());
                pattern.setSpotItWhen(entry.spotItWhen());
                pattern.setKeyIdea(entry.keyIdea());
                pattern = patternRepository.save(pattern);
                patternCount++;

                if (entry.problems() == null) continue;
                for (int i = 0; i < entry.problems().size(); i++) {
                    String title = entry.problems().get(i);
                    Problem problem = problemsByTitle.get(title);
                    if (problem == null) {
                        logger.debug("Pattern '{}' references missing problem title '{}'", entry.name(), title);
                        continue;
                    }
                    Optional<ProblemPattern> existing = problemPatternRepository.findByProblemIdAndPatternId(problem.getId(), pattern.getId());
                    if (existing.isPresent()) {
                        ProblemPattern pp = existing.get();
                        if (!Integer.valueOf(i).equals(pp.getSortOrder())) {
                            pp.setSortOrder(i);
                            problemPatternRepository.save(pp);
                        }
                    } else {
                        ProblemPattern pp = new ProblemPattern();
                        pp.setPattern(pattern);
                        pp.setProblem(problem);
                        pp.setSortOrder(i);
                        problemPatternRepository.save(pp);
                        linkCount++;
                    }
                }
            }
            logger.info("Pattern seeding complete: {} patterns synced, {} new problem-pattern links added.", patternCount, linkCount);
        } catch (Exception e) {
            logger.error("Failed to seed pattern mappings: {}", e.getMessage(), e);
        }
    }

    public record PatternSeedEntry(
            String name,
            String slug,
            Integer week,
            Integer displayOrder,
            Boolean core,
            String spotItWhen,
            String keyIdea,
            List<String> problems
    ) {}
}
