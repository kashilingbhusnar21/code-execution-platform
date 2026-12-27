package com.codeplatform.code_executor.pattern;

import com.codeplatform.code_executor.pattern.config.PatternDataSeeder.PatternSeedEntry;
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

class PatternManifestTest {

    @Test
    void manifestCoversEverySeededProblemWithNoDuplicatesOrOrphans() throws Exception {
        ClassPathResource resource = new ClassPathResource("patterns/pattern-mappings.json");
        assertTrue(resource.exists(), "pattern-mappings.json should exist on classpath");

        ObjectMapper mapper = new ObjectMapper();
        List<PatternSeedEntry> entries;
        try (InputStream is = resource.getInputStream()) {
            entries = mapper.readValue(is, new TypeReference<>() {});
        }

        assertEquals(22, entries.size(), "Expected 20 core patterns + 2 bonus groups");
        long coreCount = entries.stream().filter(e -> Boolean.TRUE.equals(e.core())).count();
        assertEquals(20, coreCount, "Expected exactly 20 core patterns");

        Set<String> slugs = new HashSet<>();
        Set<String> mappedProblems = new HashSet<>();
        for (PatternSeedEntry entry : entries) {
            assertTrue(slugs.add(entry.slug()), "Duplicate slug: " + entry.slug());
            assertNotNull(entry.spotItWhen());
            assertNotNull(entry.keyIdea());
            assertTrue(entry.problems().size() >= 2, "Pattern too small: " + entry.name());
            if (Boolean.TRUE.equals(entry.core())) {
                assertTrue(entry.problems().size() >= 3, "Core pattern must have >= 3 problems: " + entry.name());
            }
            for (String title : entry.problems()) {
                assertTrue(mappedProblems.add(title), "Problem mapped more than once: " + title);
            }
        }

        Set<String> seededTitles = collectSeededTitles();
        Set<String> missingFromPatterns = new TreeSet<>(seededTitles);
        missingFromPatterns.removeAll(mappedProblems);
        Set<String> unknownInPatterns = new TreeSet<>(mappedProblems);
        unknownInPatterns.removeAll(seededTitles);

        assertTrue(missingFromPatterns.isEmpty(), "Seeded problems missing from pattern manifest: " + missingFromPatterns);
        assertTrue(unknownInPatterns.isEmpty(), "Unknown titles in pattern manifest: " + unknownInPatterns);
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
