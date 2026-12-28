package com.codeplatform.code_executor.company.dto;

import java.util.List;

public record MostAskedResponseDTO(
        int totalCompanies,
        int totalAppearances,
        int uniqueCoveredProblems,
        List<MostAskedProblemDTO> topProblems
) {
    public record MostAskedProblemDTO(
            Long problemId,
            String title,
            String difficulty,
            int companyCount,
            int totalCompanies,
            List<String> topCompanies
    ) {}
}
