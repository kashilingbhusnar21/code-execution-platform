package com.codeplatform.code_executor.leaderboard.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LeaderboardResponseDTO {
    private String period;
    private String periodLabel;
    private int totalRankedUsers;
    private LeaderboardEntryDTO myEntry;
    private List<LeaderboardEntryDTO> entries;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LeaderboardEntryDTO {
        private int rank;
        private Long userId;
        private String username;
        private int points;
        private int solvedCount;
        private int easySolved;
        private int mediumSolved;
        private int hardSolved;
        private int firstAttemptCount;
        private int streakCount;
        private boolean me;
    }
}
