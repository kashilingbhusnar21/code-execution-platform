package com.codeplatform.code_executor.company;

import com.codeplatform.code_executor.company.config.CompanyDataSeeder.CompanySeedEntry;
import com.codeplatform.code_executor.company.entity.Company;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;

import java.io.InputStream;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class CompanyManifestTest {

    @Test
    void manifestContainsAtLeast30ValidCompaniesWithRealMappings() throws Exception {
        ClassPathResource resource = new ClassPathResource("companies/company-mappings.json");
        assertTrue(resource.exists(), "company-mappings.json should exist on classpath");

        ObjectMapper mapper = new ObjectMapper();
        List<CompanySeedEntry> entries;
        try (InputStream is = resource.getInputStream()) {
            entries = mapper.readValue(is, new TypeReference<>() {});
        }

        assertTrue(entries.size() >= 30, "Expected at least 30 companies, found " + entries.size());
        Set<String> slugs = new HashSet<>();
        for (CompanySeedEntry entry : entries) {
            assertNotNull(entry.name());
            assertNotNull(entry.slug());
            assertTrue(slugs.add(entry.slug()), "Duplicate slug: " + entry.slug());
            assertDoesNotThrow(() -> Company.Category.valueOf(entry.category()));
            assertNotNull(entry.problems());
            assertTrue(entry.problems().size() >= 10,
                    "Expected at least 10 problems for " + entry.name() + ", found " + entry.problems().size());
        }
    }
}
