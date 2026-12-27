package com.codeplatform.code_executor.pattern.dto;

import com.codeplatform.code_executor.entity.Problem.Difficulty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PatternDTO {
    private Long id;
    private String name;
    private String slug;
    private int week;
    private int displayOrder;
    private boolean core;
    private String spotItWhen;
    private String keyIdea;
    private int problemCount;
    private int solvedCount;
    private int easyCount;
    private int mediumCount;
    private int hardCount;
    private List<PatternProblemDTO> problems;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PatternProblemDTO {
        private Long id;
        private String title;
        private Difficulty difficulty;
        private boolean solved;
    }
}
