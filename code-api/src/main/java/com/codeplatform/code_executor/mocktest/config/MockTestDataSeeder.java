package com.codeplatform.code_executor.mocktest.config;

import com.codeplatform.code_executor.mocktest.entity.McqQuestion;
import com.codeplatform.code_executor.mocktest.entity.MockTest;
import com.codeplatform.code_executor.mocktest.repository.McqQuestionRepository;
import com.codeplatform.code_executor.mocktest.repository.MockTestRepository;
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

@Component
public class MockTestDataSeeder {

    private static final Logger logger = LoggerFactory.getLogger(MockTestDataSeeder.class);

    @Autowired
    private McqQuestionRepository mcqQuestionRepository;

    @Autowired
    private MockTestRepository mockTestRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Transactional
    public void seedAll() {
        int mcqsSynced = seedMcqBank();
        int testsSynced = seedMockTests();
        logger.info("Mock test seeding complete: {} MCQs synced, {} mock tests synced.", mcqsSynced, testsSynced);
    }

    private int seedMcqBank() {
        ClassPathResource resource = new ClassPathResource("mocktests/mcq-bank.json");
        if (!resource.exists()) {
            logger.warn("mocktests/mcq-bank.json not found; skipping MCQ seeding.");
            return 0;
        }
        try (InputStream is = resource.getInputStream()) {
            List<McqSeedEntry> entries = objectMapper.readValue(is, new TypeReference<>() {});
            int count = 0;
            for (McqSeedEntry entry : entries) {
                McqQuestion q = mcqQuestionRepository.findByCode(entry.code()).orElseGet(McqQuestion::new);
                q.setCode(entry.code());
                q.setSubject(entry.subject());
                q.setDifficulty(entry.difficulty());
                q.setQuestion(entry.question());
                q.setOptionsJson(objectMapper.writeValueAsString(entry.options()));
                q.setCorrectIndex(entry.correctIndex());
                q.setExplanation(entry.explanation());
                mcqQuestionRepository.save(q);
                count++;
            }
            return count;
        } catch (Exception e) {
            logger.error("Failed to seed MCQ bank: {}", e.getMessage(), e);
            return 0;
        }
    }

    private int seedMockTests() {
        ClassPathResource resource = new ClassPathResource("mocktests/mock-tests.json");
        if (!resource.exists()) {
            logger.warn("mocktests/mock-tests.json not found; skipping mock test seeding.");
            return 0;
        }
        try (InputStream is = resource.getInputStream()) {
            List<MockTestSeedEntry> entries = objectMapper.readValue(is, new TypeReference<>() {});
            int count = 0;
            for (MockTestSeedEntry entry : entries) {
                MockTest t = mockTestRepository.findBySlug(entry.slug()).orElseGet(MockTest::new);
                t.setSlug(entry.slug());
                t.setTitle(entry.title());
                t.setSubtitle(entry.subtitle());
                t.setCompanySlug(entry.companySlug());
                t.setCategory(entry.category());
                t.setDurationMinutes(entry.durationMinutes());
                t.setMcqPoints(entry.mcqPoints());
                t.setCodingPoints(entry.codingPoints());
                t.setMcqCodesJson(objectMapper.writeValueAsString(entry.mcqCodes() != null ? entry.mcqCodes() : List.of()));
                t.setCodingTitlesJson(objectMapper.writeValueAsString(entry.codingTitles() != null ? entry.codingTitles() : List.of()));
                t.setDisplayOrder(entry.displayOrder() != null ? entry.displayOrder() : 0);
                t.setPublished(entry.published() == null || entry.published());
                mockTestRepository.save(t);
                count++;
            }
            return count;
        } catch (Exception e) {
            logger.error("Failed to seed mock tests: {}", e.getMessage(), e);
            return 0;
        }
    }

    public record McqSeedEntry(
            String code,
            String subject,
            String difficulty,
            String question,
            List<String> options,
            int correctIndex,
            String explanation
    ) {}

    public record MockTestSeedEntry(
            String slug,
            String title,
            String subtitle,
            String companySlug,
            String category,
            int durationMinutes,
            int mcqPoints,
            int codingPoints,
            Integer displayOrder,
            Boolean published,
            List<String> mcqCodes,
            List<String> codingTitles
    ) {}
}
