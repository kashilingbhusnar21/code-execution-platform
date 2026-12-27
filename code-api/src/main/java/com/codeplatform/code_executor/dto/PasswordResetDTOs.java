package com.codeplatform.code_executor.dto;

public class PasswordResetDTOs {

    public record ForgotPasswordRequest(String email) {}

    public record ForgotPasswordResponse(
            String message,
            String devResetCode,
            int expiresInMinutes
    ) {}

    public record ResetPasswordRequest(
            String email,
            String code,
            String newPassword,
            String confirmPassword
    ) {}
}
