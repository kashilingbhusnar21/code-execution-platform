package com.codeplatform.code_executor.pattern.controller;

import com.codeplatform.code_executor.pattern.dto.PatternDTO;
import com.codeplatform.code_executor.pattern.service.PatternService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/patterns")
@CrossOrigin(origins = "*")
public class PatternController {

    @Autowired
    private PatternService patternService;

    @GetMapping
    public ResponseEntity<List<PatternDTO>> getAllPatterns(HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("userId");
        return ResponseEntity.ok(patternService.getAllPatterns(userId));
    }
}
