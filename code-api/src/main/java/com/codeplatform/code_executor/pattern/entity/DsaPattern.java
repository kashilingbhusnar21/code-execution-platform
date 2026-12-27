package com.codeplatform.code_executor.pattern.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "dsa_patterns")
@Getter
@Setter
@NoArgsConstructor
public class DsaPattern {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false, unique = true, length = 120)
    private String name;

    @Column(name = "slug", nullable = false, unique = true, length = 120)
    private String slug;

    @Column(name = "week_number", nullable = false)
    private Integer weekNumber = 1;

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder = 0;

    @Column(name = "is_core", nullable = false)
    private Boolean core = true;

    @Column(name = "spot_it_when", columnDefinition = "TEXT")
    private String spotItWhen;

    @Column(name = "key_idea", columnDefinition = "TEXT")
    private String keyIdea;
}
