package com.codeplatform.code_executor.security;

import java.util.regex.Pattern;

/**
 * Shared validation rules for user registration and password resets.
 * Login deliberately skips these checks so legacy accounts remain accessible.
 */
public final class PasswordPolicy {

    public static final int MIN_PASSWORD_LENGTH = 6;
    public static final int MAX_PASSWORD_LENGTH = 72; // BCrypt effective limit
    public static final int MIN_USERNAME_LENGTH = 2;
    public static final int MAX_USERNAME_LENGTH = 40;

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,}$");
    private static final Pattern HAS_LETTER = Pattern.compile("[A-Za-z]");
    private static final Pattern HAS_DIGIT_OR_SPECIAL = Pattern.compile("[0-9]|[^A-Za-z0-9\\s]");

    private PasswordPolicy() {}

    public static void validateUsername(String username) {
        if (username == null || username.trim().length() < MIN_USERNAME_LENGTH
                || username.trim().length() > MAX_USERNAME_LENGTH) {
            throw new IllegalArgumentException(
                    "Username must be between " + MIN_USERNAME_LENGTH + " and " + MAX_USERNAME_LENGTH + " characters.");
        }
    }

    public static String normalizeAndValidateEmail(String email) {
        String normalized = email == null ? "" : email.trim().toLowerCase();
        if (normalized.isEmpty() || !EMAIL_PATTERN.matcher(normalized).matches()) {
            throw new IllegalArgumentException("Please enter a valid email address.");
        }
        return normalized;
    }

    public static void validatePasswordAndConfirm(String password, String confirmPassword) {
        if (password == null || password.length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalArgumentException(
                    "Password must be at least " + MIN_PASSWORD_LENGTH + " characters long.");
        }
        if (password.length() > MAX_PASSWORD_LENGTH) {
            throw new IllegalArgumentException(
                    "Password cannot exceed " + MAX_PASSWORD_LENGTH + " characters.");
        }
        if (!HAS_LETTER.matcher(password).find() || !HAS_DIGIT_OR_SPECIAL.matcher(password).find()) {
            throw new IllegalArgumentException(
                    "Password must contain at least one letter and one number or special character.");
        }
        if (confirmPassword == null || !password.equals(confirmPassword)) {
            throw new IllegalArgumentException("Passwords do not match.");
        }
    }
}
