package com.codeplatform.code_executor.company.controller;

import com.codeplatform.code_executor.company.dto.CompanyDetailDTO;
import com.codeplatform.code_executor.company.dto.CompanySummaryDTO;
import com.codeplatform.code_executor.company.dto.MostAskedResponseDTO;
import com.codeplatform.code_executor.company.service.CompanyService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/companies")
@CrossOrigin(origins = "*")
public class CompanyController {

    @Autowired
    private CompanyService companyService;

    @GetMapping
    public ResponseEntity<List<CompanySummaryDTO>> getAllCompanies(HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("userId");
        return ResponseEntity.ok(companyService.getAllCompanies(userId));
    }

    @GetMapping("/most-asked")
    public ResponseEntity<MostAskedResponseDTO> getMostAsked(
            @RequestParam(defaultValue = "6") int limit) {
        return ResponseEntity.ok(companyService.getMostAsked(limit));
    }

    @GetMapping("/{slug}/problems")
    public ResponseEntity<?> getCompanyProblems(@PathVariable String slug, HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("userId");
        try {
            CompanyDetailDTO detail = companyService.getCompanyDetail(slug, userId);
            return ResponseEntity.ok(detail);
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(404).body(Map.of("message", e.getMessage()));
        }
    }
}
