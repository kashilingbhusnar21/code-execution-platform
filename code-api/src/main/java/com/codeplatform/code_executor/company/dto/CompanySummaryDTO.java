package com.codeplatform.code_executor.company.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CompanySummaryDTO {
    private Long id;
    private String name;
    private String slug;
    private String category;
    private int problemCount;
    private int solvedCount;
    private int easyCount;
    private int mediumCount;
    private int hardCount;
}
