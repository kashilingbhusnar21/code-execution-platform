package com.codeplatform.code_executor.pattern.entity;

import com.codeplatform.code_executor.entity.Problem;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
    name = "problem_patterns",
    uniqueConstraints = @UniqueConstraint(columnNames = {"problem_id", "pattern_id"})
)
@Getter
@Setter
@NoArgsConstructor
public class ProblemPattern {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "problem_id", nullable = false)
    private Problem problem;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pattern_id", nullable = false)
    private DsaPattern pattern;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 0;
}
