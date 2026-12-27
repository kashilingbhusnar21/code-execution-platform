package com.codeplatform.code_executor.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class AuthResponse {
    private String token;
    private Long userId;
    private String username;
    private String email;
    private Integer streakCount;
    private String role;

    public AuthResponse(String token, Long userId, String username, String email, Integer streakCount) {
        this(token, userId, username, email, streakCount, "USER");
    }
}
