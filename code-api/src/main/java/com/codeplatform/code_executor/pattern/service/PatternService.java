package com.codeplatform.code_executor.pattern.service;

import com.codeplatform.code_executor.entity.Problem;
import com.codeplatform.code_executor.entity.Problem.Difficulty;
import com.codeplatform.code_executor.pattern.dto.PatternDTO;
import com.codeplatform.code_executor.pattern.dto.PatternDTO.PatternProblemDTO;
import com.codeplatform.code_executor.pattern.entity.DsaPattern;
import com.codeplatform.code_executor.pattern.entity.ProblemPattern;
import com.codeplatform.code_executor.pattern.repository.DsaPatternRepository;
import com.codeplatform.code_executor.pattern.repository.ProblemPatternRepository;
import com.codeplatform.code_executor.repository.SubmissionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class PatternService {

    @Autowired
    private DsaPatternRepository patternRepository;

    @Autowired
    private ProblemPatternRepository problemPatternRepository;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Transactional(readOnly = true)
    public List<PatternDTO> getAllPatterns(Long userId) {
        Set<Long> solvedSet = Collections.emptySet();
        if (userId != null) {
            List<Long> solvedIds = submissionRepository.findSolvedProblemIdsByUserId(userId);
            solvedSet = solvedIds == null ? Collections.emptySet() : new HashSet<>(solvedIds);
        }

        List<DsaPattern> patterns = patternRepository.findAllByOrderByDisplayOrderAscNameAsc();
        List<ProblemPattern> links = problemPatternRepository.findAllWithProblemAndPattern();
        Map<Long, List<ProblemPattern>> byPattern = links.stream()
                .collect(Collectors.groupingBy(pp -> pp.getPattern().getId()));

        List<PatternDTO> result = new ArrayList<>();
        for (DsaPattern pattern : patterns) {
            List<ProblemPattern> patLinks = byPattern.getOrDefault(pattern.getId(), Collections.emptyList());
            int easy = 0, medium = 0, hard = 0, solved = 0;
            List<PatternProblemDTO> problemDTOs = new ArrayList<>();
            for (ProblemPattern pp : patLinks) {
                Problem p = pp.getProblem();
                boolean isSolved = solvedSet.contains(p.getId());
                if (p.getDifficulty() == Difficulty.EASY) easy++;
                else if (p.getDifficulty() == Difficulty.MEDIUM) medium++;
                else if (p.getDifficulty() == Difficulty.HARD) hard++;
                if (isSolved) solved++;
                problemDTOs.add(new PatternProblemDTO(p.getId(), p.getTitle(), p.getDifficulty(), isSolved));
            }
            result.add(new PatternDTO(
                    pattern.getId(),
                    pattern.getName(),
                    pattern.getSlug(),
                    pattern.getWeekNumber(),
                    pattern.getDisplayOrder(),
                    Boolean.TRUE.equals(pattern.getCore()),
                    pattern.getSpotItWhen(),
                    pattern.getKeyIdea(),
                    patLinks.size(),
                    solved,
                    easy,
                    medium,
                    hard,
                    problemDTOs
            ));
        }
        return result;
    }
}
