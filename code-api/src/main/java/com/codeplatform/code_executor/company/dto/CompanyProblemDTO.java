package com.codeplatform.code_executor.company.dto;

import com.codeplatform.code_executor.dto.TopicDTO;
import com.codeplatform.code_executor.entity.Problem.Difficulty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Set;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CompanyProblemDTO {
    private Long id;
    private String title;
    private Difficulty difficulty;
    private Set<TopicDTO> topics;
    private Double frequency;
    private boolean solved;
}
