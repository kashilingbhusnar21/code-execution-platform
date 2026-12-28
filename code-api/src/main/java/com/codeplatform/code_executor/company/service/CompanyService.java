package com.codeplatform.code_executor.company.service;

import com.codeplatform.code_executor.company.dto.CompanyDetailDTO;
import com.codeplatform.code_executor.company.dto.CompanyProblemDTO;
import com.codeplatform.code_executor.company.dto.CompanySummaryDTO;
import com.codeplatform.code_executor.company.dto.MostAskedResponseDTO;
import com.codeplatform.code_executor.company.dto.MostAskedResponseDTO.MostAskedProblemDTO;
import com.codeplatform.code_executor.company.entity.Company;
import com.codeplatform.code_executor.company.entity.ProblemCompany;
import com.codeplatform.code_executor.company.repository.CompanyRepository;
import com.codeplatform.code_executor.company.repository.ProblemCompanyRepository;
import com.codeplatform.code_executor.dto.TopicDTO;
import com.codeplatform.code_executor.entity.Problem;
import com.codeplatform.code_executor.entity.Problem.Difficulty;
import com.codeplatform.code_executor.repository.SubmissionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class CompanyService {

    @Autowired
    private CompanyRepository companyRepository;

    @Autowired
    private ProblemCompanyRepository problemCompanyRepository;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Transactional(readOnly = true)
    public List<CompanySummaryDTO> getAllCompanies(Long userId) {
        Set<Long> solvedSet = getSolvedSet(userId);
        List<Company> companies = companyRepository.findAllByOrderByDisplayOrderAscNameAsc();
        List<ProblemCompany> allMappings = problemCompanyRepository.findAllWithProblemAndCompany();

        Map<Long, List<ProblemCompany>> byCompany = allMappings.stream()
                .collect(Collectors.groupingBy(pc -> pc.getCompany().getId()));

        List<CompanySummaryDTO> result = new ArrayList<>();
        for (Company company : companies) {
            List<ProblemCompany> links = byCompany.getOrDefault(company.getId(), Collections.emptyList());
            result.add(toSummary(company, links, solvedSet));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public CompanyDetailDTO getCompanyDetail(String slug, Long userId) {
        Company company = companyRepository.findBySlug(slug)
                .orElseThrow(() -> new NoSuchElementException("Company not found: " + slug));

        Set<Long> solvedSet = getSolvedSet(userId);
        List<ProblemCompany> links = problemCompanyRepository.findByCompanySlugOrderByFrequencyDesc(slug);

        List<CompanyProblemDTO> problems = links.stream()
                .map(pc -> {
                    Problem p = pc.getProblem();
                    Set<TopicDTO> topics = p.getTopics() == null ? Collections.emptySet() :
                            p.getTopics().stream()
                                    .map(t -> new TopicDTO(t.getId(), t.getName(), t.getDescription()))
                                    .collect(Collectors.toSet());
                    return new CompanyProblemDTO(
                            p.getId(),
                            p.getTitle(),
                            p.getDifficulty(),
                            topics,
                            pc.getFrequency(),
                            solvedSet.contains(p.getId())
                    );
                })
                .collect(Collectors.toList());

        return new CompanyDetailDTO(toSummary(company, links, solvedSet), problems);
    }

    @Transactional(readOnly = true)
    public MostAskedResponseDTO getMostAsked(int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 50));
        int totalCompanies = (int) companyRepository.count();
        List<ProblemCompany> allMappings = problemCompanyRepository.findAllWithProblemAndCompany();

        Map<Long, List<ProblemCompany>> byProblem = allMappings.stream()
                .collect(Collectors.groupingBy(pc -> pc.getProblem().getId()));

        List<MostAskedProblemDTO> ranked = new ArrayList<>();
        for (List<ProblemCompany> links : byProblem.values()) {
            if (links.isEmpty()) continue;
            Problem p = links.get(0).getProblem();
            List<String> topNames = links.stream()
                    .sorted(Comparator.comparingInt(pc -> pc.getCompany().getDisplayOrder()))
                    .map(pc -> pc.getCompany().getName())
                    .distinct()
                    .limit(4)
                    .toList();
            ranked.add(new MostAskedProblemDTO(
                    p.getId(),
                    p.getTitle(),
                    p.getDifficulty().name(),
                    links.size(),
                    totalCompanies,
                    topNames
            ));
        }

        ranked.sort(Comparator.comparingInt(MostAskedProblemDTO::companyCount).reversed()
                .thenComparing(MostAskedProblemDTO::title));

        return new MostAskedResponseDTO(
                totalCompanies,
                allMappings.size(),
                byProblem.size(),
                ranked.stream().limit(safeLimit).toList()
        );
    }

    private CompanySummaryDTO toSummary(Company company, List<ProblemCompany> links, Set<Long> solvedSet) {
        int easy = 0, medium = 0, hard = 0, solved = 0;
        for (ProblemCompany pc : links) {
            Problem p = pc.getProblem();
            if (p.getDifficulty() == Difficulty.EASY) easy++;
            else if (p.getDifficulty() == Difficulty.MEDIUM) medium++;
            else if (p.getDifficulty() == Difficulty.HARD) hard++;
            if (solvedSet.contains(p.getId())) solved++;
        }
        return new CompanySummaryDTO(
                company.getId(),
                company.getName(),
                company.getSlug(),
                company.getCategory().name(),
                links.size(),
                solved,
                easy,
                medium,
                hard
        );
    }

    private Set<Long> getSolvedSet(Long userId) {
        if (userId == null) return Collections.emptySet();
        List<Long> solvedIds = submissionRepository.findSolvedProblemIdsByUserId(userId);
        return solvedIds == null ? Collections.emptySet() : new HashSet<>(solvedIds);
    }
}
