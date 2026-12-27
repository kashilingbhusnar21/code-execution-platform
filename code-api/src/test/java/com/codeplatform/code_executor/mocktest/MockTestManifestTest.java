package com.codeplatform.code_executor.mocktest;

import com.codeplatform.code_executor.mocktest.config.MockTestDataSeeder.McqSeedEntry;
import com.codeplatform.code_executor.mocktest.config.MockTestDataSeeder.MockTestSeedEntry;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.*;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;

class MockTestManifestTest {

    @Test
    void mcqBankAndMockTestsAreValidAndNonOverlapping() throws Exception {
        ObjectMapper mapper = new ObjectMapper();

        ClassPathResource mcqRes = new ClassPathResource("mocktests/mcq-bank.json");
        ClassPathResource testRes = new ClassPathResource("mocktests/mock-tests.json");
        assertTrue(mcqRes.exists(), "mcq-bank.json must exist on classpath");
        assertTrue(testRes.exists(), "mock-tests.json must exist on classpath");

        List<McqSeedEntry> mcqs;
        try (InputStream is = mcqRes.getInputStream()) {
            mcqs = mapper.readValue(is, new TypeReference<>() {});
        }
        List<MockTestSeedEntry> tests;
        try (InputStream is = testRes.getInputStream()) {
            tests = mapper.readValue(is, new TypeReference<>() {});
        }

        assertEquals(110, mcqs.size(), "Expected 110 unique MCQs");
        Set<String> allMcqCodes = new HashSet<>();
        Set<String> allQuestions = new HashSet<>();
        for (McqSeedEntry q : mcqs) {
            assertTrue(allMcqCodes.add(q.code()), "Duplicate MCQ code: " + q.code());
            assertTrue(allQuestions.add(q.question().trim()), "Duplicate MCQ prompt: " + q.code());
            assertNotNull(q.options());
            assertEquals(4, q.options().size(), "Expected 4 options in " + q.code());
            assertEquals(4, new HashSet<>(q.options()).size(), "Duplicate options in " + q.code());
            assertTrue(q.correctIndex() >= 0 && q.correctIndex() <= 3, "Invalid correctIndex in " + q.code());
            assertNotNull(q.explanation());
            assertFalse(q.explanation().isBlank(), "Empty explanation in " + q.code());
        }

        assertEquals(6, tests.size(), "Expected 6 curated mock tests");
        Set<String> seededTitles = collectSeededTitles();
        Set<String> usedMcqs = new HashSet<>();
        Set<String> usedCoding = new HashSet<>();
        Set<String> slugs = new HashSet<>();

        for (MockTestSeedEntry t : tests) {
            assertTrue(slugs.add(t.slug()), "Duplicate test slug: " + t.slug());
            assertTrue(t.durationMinutes() > 0, "Duration must be positive: " + t.slug());
            for (String code : t.mcqCodes()) {
                assertTrue(allMcqCodes.contains(code), "Unknown MCQ code " + code + " in " + t.slug());
                assertTrue(usedMcqs.add(code), "Overlapping MCQ code across tests: " + code);
            }
            for (String title : t.codingTitles()) {
                assertNotEquals("Longest Repeating Character Replacement", title,
                        "Do not reference missing DB title");
                assertTrue(seededTitles.contains(title),
                        "Unknown coding title '" + title + "' in " + t.slug());
                assertTrue(usedCoding.add(title), "Overlapping coding problem across tests: " + title);
            }
        }

        assertEquals(90, usedMcqs.size(), "Expected 90 unique MCQs across tests (20 spare)");
        assertEquals(12, usedCoding.size(), "Expected 12 unique coding problems across tests");
    }

    private Set<String> collectSeededTitles() throws IOException {
        Path configDir = Paths.get("src/main/java/com/codeplatform/code_executor/config");
        Set<String> titles = new HashSet<>();
        Pattern p = Pattern.compile("\\.setTitle\\(\"([^\"]+)\"\\)");
        try (var stream = Files.list(configDir)) {
            for (Path file : stream.toList()) {
                if (!file.toString().endsWith(".java")) continue;
                String content = Files.readString(file);
                Matcher m = p.matcher(content);
                while (m.find()) {
                    titles.add(m.group(1));
                }
            }
        }
        return titles;
    }
}
