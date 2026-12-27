package com.codeplatform.code_executor.mocktest.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "mcq_questions")
@Getter
@Setter
public class McqQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "code", nullable = false, unique = true, length = 32)
    private String code;

    @Column(name = "subject", nullable = false, length = 32)
    private String subject;

    @Column(name = "difficulty", nullable = false, length = 16)
    private String difficulty;

    @Column(name = "question", nullable = false, columnDefinition = "TEXT")
    private String question;

    @Column(name = "options_json", nullable = false, columnDefinition = "TEXT")
    private String optionsJson;

    @Column(name = "correct_index", nullable = false)
    private Integer correctIndex;

    @Column(name = "explanation", nullable = false, columnDefinition = "TEXT")
    private String explanation;
}
