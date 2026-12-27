package com.codeplatform.code_executor.company.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CompanyDetailDTO {
    private CompanySummaryDTO company;
    private List<CompanyProblemDTO> problems;
}
