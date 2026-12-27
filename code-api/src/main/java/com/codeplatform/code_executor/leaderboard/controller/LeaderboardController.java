package com.codeplatform.code_executor.leaderboard.controller;

import com.codeplatform.code_executor.leaderboard.dto.LeaderboardResponseDTO;
import com.codeplatform.code_executor.leaderboard.service.LeaderboardService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/leaderboard")
@CrossOrigin(origins = "*")
public class LeaderboardController {

    @Autowired
    private LeaderboardService leaderboardService;

    @GetMapping
    public ResponseEntity<LeaderboardResponseDTO> getLeaderboard(
            @RequestParam(defaultValue = "monthly") String period,
            HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("userId");
        return ResponseEntity.ok(leaderboardService.getLeaderboard(period, userId));
    }
}
