package com.codeplatform.code_executor.mocktest.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "mock_tests")
@Getter
@Setter
public class MockTest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "slug", nullable = false, unique = true, length = 80)
    private String slug;

    @Column(name = "title", nullable = false, length = 120)
    private String title;

    @Column(name = "subtitle", length = 255)
    private String subtitle;

    @Column(name = "company_slug", length = 80)
    private String companySlug;

    @Column(name = "category", nullable = false, length = 32)
    private String category;

    @Column(name = "duration_minutes", nullable = false)
    private Integer durationMinutes;

    @Column(name = "mcq_points", nullable = false)
    private Integer mcqPoints;

    @Column(name = "coding_points", nullable = false)
    private Integer codingPoints;

    @Column(name = "mcq_codes_json", nullable = false, columnDefinition = "TEXT")
    private String mcqCodesJson;

    @Column(name = "coding_titles_json", nullable = false, columnDefinition = "TEXT")
    private String codingTitlesJson;

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder = 0;

    @Column(name = "published", nullable = false)
    private boolean published = true;
}
