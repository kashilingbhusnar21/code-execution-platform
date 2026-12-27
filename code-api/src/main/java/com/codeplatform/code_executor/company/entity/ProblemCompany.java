package com.codeplatform.code_executor.company.entity;

import com.codeplatform.code_executor.entity.Problem;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
    name = "problem_companies",
    uniqueConstraints = @UniqueConstraint(columnNames = {"problem_id", "company_id"})
)
@Getter
@Setter
@NoArgsConstructor
public class ProblemCompany {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "problem_id", nullable = false)
    private Problem problem;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @Column(name = "frequency", nullable = false)
    private Double frequency = 0.0;
}
