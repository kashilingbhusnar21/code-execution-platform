package com.codeplatform.code_executor.service;

import com.codeplatform.code_executor.dto.AuthResponse;
import com.codeplatform.code_executor.dto.LoginRequest;
import com.codeplatform.code_executor.dto.PasswordResetDTOs.*;
import com.codeplatform.code_executor.dto.RegisterRequest;
import com.codeplatform.code_executor.entity.EmailVerificationToken;
import com.codeplatform.code_executor.entity.PasswordResetToken;
import com.codeplatform.code_executor.entity.User;
import com.codeplatform.code_executor.repository.EmailVerificationTokenRepository;
import com.codeplatform.code_executor.repository.PasswordResetTokenRepository;
import com.codeplatform.code_executor.repository.UserRepository;
import com.codeplatform.code_executor.security.AuthRateLimiter;
import com.codeplatform.code_executor.security.JwtUtil;
import com.codeplatform.code_executor.security.PasswordPolicy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class AuthService {

    private static final Logger logger = LoggerFactory.getLogger(AuthService.class);
    static final int RESET_EXPIRY_MINUTES = 10;
    static final int RESET_MAX_ATTEMPTS = 5;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordResetTokenRepository resetTokenRepository;

    @Autowired
    private EmailVerificationTokenRepository emailVerificationTokenRepository;

    @Autowired
    private EmailService emailService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private AuthRateLimiter authRateLimiter;

    @Value("${auth.dev-show-reset-code:false}")
    private boolean devShowResetCode;

    public void setDevShowResetCode(boolean devShowResetCode) {
        this.devShowResetCode = devShowResetCode;
    }

    public AuthResponse register(RegisterRequest request) {
        return register(request, null);
    }

    // Intentionally non-transactional so SMTP network latency never pins a JDBC pool connection.
    public ForgotPasswordResponse sendRegistrationOtp(RegisterRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Invalid registration request.");
        }
        PasswordPolicy.validateUsername(request.getUsername());
        String email = PasswordPolicy.normalizeAndValidateEmail(request.getEmail());
        PasswordPolicy.validatePasswordAndConfirm(request.getPassword(), request.getConfirmPassword());

        AuthRateLimiter.Decision limit = authRateLimiter.tryAcquireSignupOtp(email);
        if (!limit.allowed()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many OTP requests. Please wait " + formatWait(limit.retryAfterSeconds()) + " and try again.");
        }

        if (userRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw new IllegalArgumentException("Email already registered");
        }

        List<EmailVerificationToken> oldTokens = emailVerificationTokenRepository.findByEmailAndUsedFalse(email);
        for (EmailVerificationToken old : oldTokens) {
            old.setUsed(true);
            emailVerificationTokenRepository.save(old);
        }

        String code = String.valueOf(100_000 + SECURE_RANDOM.nextInt(900_000));
        EmailVerificationToken token = new EmailVerificationToken();
        token.setEmail(email);
        token.setCodeHash(passwordEncoder.encode(code));
        token.setExpiresAt(LocalDateTime.now().plusMinutes(RESET_EXPIRY_MINUTES));
        token.setAttempts(0);
        token.setUsed(false);
        emailVerificationTokenRepository.save(token);

        boolean sent = emailService.sendOtpEmail(email, code, "SIGNUP");
        if (!sent) {
            if (devShowResetCode && !emailService.isConfigured()) {
                logger.warn("DEV_SHOW_RESET_CODE enabled without SMTP — returning signup OTP preview (NEVER enable in production!)");
                return new ForgotPasswordResponse("Verification code generated (local dev preview).", code, RESET_EXPIRY_MINUTES);
            }
            token.setUsed(true);
            emailVerificationTokenRepository.save(token);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Unable to send verification email right now. Please try again shortly.");
        }

        return new ForgotPasswordResponse(
                "A 6-digit verification code has been sent to your email inbox (check Spam if needed).",
                null,
                RESET_EXPIRY_MINUTES
        );
    }

    @Transactional
    public AuthResponse register(RegisterRequest request, String clientIp) {
        AuthRateLimiter.Decision regLimit = authRateLimiter.tryAcquireRegister(clientIp);
        if (!regLimit.allowed()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many registration attempts. Please try again in " + formatWait(regLimit.retryAfterSeconds()) + ".");
        }

        PasswordPolicy.validateUsername(request.getUsername());
        String email = PasswordPolicy.normalizeAndValidateEmail(request.getEmail());
        PasswordPolicy.validatePasswordAndConfirm(request.getPassword(), request.getConfirmPassword());

        String otp = request.getOtp() == null ? "" : request.getOtp().trim();
        if (!otp.matches("\\d{6}")) {
            throw new IllegalArgumentException("Please enter the 6-digit verification code sent to your email.");
        }

        if (userRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw new IllegalArgumentException("Email already registered");
        }

        EmailVerificationToken token = emailVerificationTokenRepository
                .findTopByEmailAndUsedFalseOrderByCreatedAtDesc(email)
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired verification code."));

        if (LocalDateTime.now().isAfter(token.getExpiresAt()) || token.getAttempts() >= RESET_MAX_ATTEMPTS) {
            token.setUsed(true);
            emailVerificationTokenRepository.save(token);
            throw new IllegalArgumentException("Invalid or expired verification code.");
        }

        if (!passwordEncoder.matches(otp, token.getCodeHash())) {
            int nextAttempts = token.getAttempts() + 1;
            token.setAttempts(nextAttempts);
            if (nextAttempts >= RESET_MAX_ATTEMPTS) {
                token.setUsed(true);
            }
            emailVerificationTokenRepository.save(token);
            throw new IllegalArgumentException("Invalid or expired verification code.");
        }

        token.setUsed(true);
        emailVerificationTokenRepository.save(token);

        User user = new User();
        user.setUsername(request.getUsername().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(User.Role.USER);

        User savedUser = userRepository.save(user);
        String role = resolveRole(savedUser);
        String jwt = jwtUtil.generateToken(savedUser.getEmail(), savedUser.getId(), role);

        return new AuthResponse(jwt, savedUser.getId(), savedUser.getUsername(), savedUser.getEmail(), savedUser.getStreakCount(), role);
    }

    public AuthResponse login(LoginRequest request) {
        String email = request.getEmail() == null ? "" : request.getEmail().trim().toLowerCase();
        if (email.isEmpty() || request.getPassword() == null || request.getPassword().isEmpty()) {
            throw new IllegalArgumentException("Invalid email or password");
        }

        AuthRateLimiter.Decision lock = authRateLimiter.checkLoginAllowed(email);
        if (!lock.allowed()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many failed login attempts. Please wait " + formatWait(lock.retryAfterSeconds()) + " and try again.");
        }

        User user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            authRateLimiter.recordLoginFailure(email);
            throw new IllegalArgumentException("Invalid email or password");
        }

        authRateLimiter.clearLoginFailures(email);
        String role = resolveRole(user);
        String token = jwtUtil.generateToken(user.getEmail(), user.getId(), role);

        return new AuthResponse(token, user.getId(), user.getUsername(), user.getEmail(), user.getStreakCount(), role);
    }

    // Intentionally non-transactional so SMTP network latency never pins a JDBC pool connection.
    public ForgotPasswordResponse requestPasswordReset(ForgotPasswordRequest request) {
        String email = PasswordPolicy.normalizeAndValidateEmail(request != null ? request.email() : null);

        AuthRateLimiter.Decision limit = authRateLimiter.tryAcquireResetRequest(email);
        if (!limit.allowed()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many reset requests. Please wait " + formatWait(limit.retryAfterSeconds()) + " and try again.");
        }

        String genericMsg = "If an account exists for this email, a 6-digit reset code has been sent to your email inbox.";
        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(email);
        if (userOpt.isEmpty()) {
            return new ForgotPasswordResponse(genericMsg, null, RESET_EXPIRY_MINUTES);
        }

        User user = userOpt.get();
        // Invalidate any previous active reset codes for this user
        List<PasswordResetToken> oldTokens = resetTokenRepository.findByUserIdAndUsedFalse(user.getId());
        for (PasswordResetToken old : oldTokens) {
            old.setUsed(true);
            resetTokenRepository.save(old);
        }

        String code = String.valueOf(100_000 + SECURE_RANDOM.nextInt(900_000));
        PasswordResetToken token = new PasswordResetToken();
        token.setUserId(user.getId());
        token.setCodeHash(passwordEncoder.encode(code));
        token.setExpiresAt(LocalDateTime.now().plusMinutes(RESET_EXPIRY_MINUTES));
        token.setAttempts(0);
        token.setUsed(false);
        resetTokenRepository.save(token);

        boolean sent = emailService.sendOtpEmail(email, code, "RESET");
        if (sent) {
            return new ForgotPasswordResponse(genericMsg, null, RESET_EXPIRY_MINUTES);
        }

        // Security guard: NEVER expose a reset code for ADMIN accounts or when SMTP is configured/dev flag is off.
        if (devShowResetCode && !emailService.isConfigured() && user.getRole() != User.Role.ADMIN) {
            logger.warn("DEV_SHOW_RESET_CODE enabled without SMTP — returning reset code for non-admin userId={} (NEVER enable in production!)", user.getId());
            return new ForgotPasswordResponse(genericMsg, code, RESET_EXPIRY_MINUTES);
        }

        token.setUsed(true);
        resetTokenRepository.save(token);
        logger.warn("Password reset OTP email could not be delivered for userId={}", user.getId());
        return new ForgotPasswordResponse(genericMsg, null, RESET_EXPIRY_MINUTES);
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Invalid reset request.");
        }
        String email = PasswordPolicy.normalizeAndValidateEmail(request.email());
        String code = request.code() == null ? "" : request.code().trim();
        if (!code.matches("\\d{6}")) {
            throw new IllegalArgumentException("Please enter the 6-digit reset code.");
        }
        PasswordPolicy.validatePasswordAndConfirm(request.newPassword(), request.confirmPassword());

        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired reset code."));

        PasswordResetToken token = resetTokenRepository
                .findTopByUserIdAndUsedFalseOrderByCreatedAtDesc(user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired reset code."));

        if (LocalDateTime.now().isAfter(token.getExpiresAt()) || token.getAttempts() >= RESET_MAX_ATTEMPTS) {
            token.setUsed(true);
            resetTokenRepository.save(token);
            throw new IllegalArgumentException("Invalid or expired reset code.");
        }

        if (!passwordEncoder.matches(code, token.getCodeHash())) {
            int nextAttempts = token.getAttempts() + 1;
            token.setAttempts(nextAttempts);
            if (nextAttempts >= RESET_MAX_ATTEMPTS) {
                token.setUsed(true);
            }
            resetTokenRepository.save(token);
            throw new IllegalArgumentException("Invalid or expired reset code.");
        }

        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);

        token.setUsed(true);
        resetTokenRepository.save(token);
        authRateLimiter.clearLoginFailures(email);
        logger.info("Password successfully reset for userId={}", user.getId());
    }

    public AuthResponse getUserById(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        return new AuthResponse(
                null,
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getStreakCount(),
                resolveRole(user)
        );
    }

    private String resolveRole(User user) {
        return user.getRole() != null ? user.getRole().name() : User.Role.USER.name();
    }

    private String formatWait(long seconds) {
        if (seconds >= 60) {
            long mins = (long) Math.ceil(seconds / 60.0);
            return mins + (mins == 1 ? " minute" : " minutes");
        }
        return seconds + "s";
    }
}
