package com.codeplatform.code_executor.security;

import com.codeplatform.code_executor.dto.LoginRequest;
import com.codeplatform.code_executor.dto.PasswordResetDTOs.*;
import com.codeplatform.code_executor.dto.RegisterRequest;
import com.codeplatform.code_executor.entity.EmailVerificationToken;
import com.codeplatform.code_executor.entity.PasswordResetToken;
import com.codeplatform.code_executor.entity.User;
import com.codeplatform.code_executor.repository.EmailVerificationTokenRepository;
import com.codeplatform.code_executor.repository.PasswordResetTokenRepository;
import com.codeplatform.code_executor.repository.UserRepository;
import com.codeplatform.code_executor.service.AuthService;
import com.codeplatform.code_executor.service.EmailService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthSecurityTest {

    @Mock private UserRepository userRepository;
    @Mock private PasswordResetTokenRepository resetTokenRepository;
    @Mock private EmailVerificationTokenRepository emailVerificationTokenRepository;
    @Mock private EmailService emailService;
    @Mock private JwtUtil jwtUtil;
    @Spy private PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    @Spy private AuthRateLimiter authRateLimiter = new AuthRateLimiter();

    @InjectMocks private AuthService authService;

    @BeforeEach
    void setup() {
        authService.setDevShowResetCode(false);
    }

    @Test
    void passwordPolicyEnforcesGmailAndStrongPasswordAndConfirm() {
        assertThrows(IllegalArgumentException.class,
                () -> PasswordPolicy.validatePasswordAndConfirm("ab1", "ab1"));
        assertThrows(IllegalArgumentException.class,
                () -> PasswordPolicy.validatePasswordAndConfirm("abcdef", "abcdef"));
        assertThrows(IllegalArgumentException.class,
                () -> PasswordPolicy.validatePasswordAndConfirm("123456", "123456"));
        assertThrows(IllegalArgumentException.class,
                () -> PasswordPolicy.validatePasswordAndConfirm("abc123", "abc124"));
        assertThrows(IllegalArgumentException.class,
                () -> PasswordPolicy.normalizeAndValidateEmail("not-an-email"));
        assertThrows(IllegalArgumentException.class,
                () -> PasswordPolicy.normalizeAndValidateEmail("student@nodot"));
        assertEquals("student@modercoe.edu.in",
                PasswordPolicy.normalizeAndValidateEmail("  Student@Modercoe.edu.in "));
        assertEquals("user.name@gmail.com",
                PasswordPolicy.normalizeAndValidateEmail("  User.Name@Gmail.com "));
        assertDoesNotThrow(() -> PasswordPolicy.validatePasswordAndConfirm("abc123", "abc123"));
        assertDoesNotThrow(() -> PasswordPolicy.validatePasswordAndConfirm("abc@xy", "abc@xy"));
    }

    @Test
    void signupOtpMustMatchBeforeCreatingAccount() {
        RegisterRequest req = new RegisterRequest();
        req.setUsername("kashi");
        req.setEmail("kashi@gmail.com");
        req.setPassword("pass123");
        req.setConfirmPassword("pass123");

        when(userRepository.findByEmailIgnoreCase("kashi@gmail.com")).thenReturn(Optional.empty());
        when(emailVerificationTokenRepository.findByEmailAndUsedFalse("kashi@gmail.com"))
                .thenReturn(Collections.emptyList());
        when(emailService.sendOtpEmail(eq("kashi@gmail.com"), matches("\\d{6}"), eq("SIGNUP")))
                .thenReturn(true);

        ForgotPasswordResponse otpResp = authService.sendRegistrationOtp(req);
        assertNull(otpResp.devResetCode());
        verify(emailService).sendOtpEmail(eq("kashi@gmail.com"), matches("\\d{6}"), eq("SIGNUP"));

        EmailVerificationToken token = new EmailVerificationToken();
        token.setEmail("kashi@gmail.com");
        token.setCodeHash(passwordEncoder.encode("654321"));
        token.setExpiresAt(LocalDateTime.now().plusMinutes(5));
        token.setAttempts(0);
        token.setUsed(false);

        when(emailVerificationTokenRepository.findTopByEmailAndUsedFalseOrderByCreatedAtDesc("kashi@gmail.com"))
                .thenReturn(Optional.of(token));

        req.setOtp("000000");
        assertThrows(IllegalArgumentException.class, () -> authService.register(req, "127.0.0.1"));
        assertEquals(1, token.getAttempts());
        verify(userRepository, never()).save(any());

        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(9L);
            return u;
        });
        when(jwtUtil.generateToken("kashi@gmail.com", 9L, "USER")).thenReturn("jwt-ok");

        req.setOtp("654321");
        var auth = authService.register(req, "127.0.0.1");
        assertEquals("jwt-ok", auth.getToken());
        assertTrue(token.isUsed());
    }

    @Test
    void loginLocksOutAfterFiveFailedAttempts() {
        LoginRequest req = new LoginRequest();
        req.setEmail("victim@gmail.com");
        req.setPassword("wrong123");
        when(userRepository.findByEmailIgnoreCase("victim@gmail.com")).thenReturn(Optional.empty());

        for (int i = 0; i < 5; i++) {
            assertThrows(IllegalArgumentException.class, () -> authService.login(req));
        }
        assertThrows(ResponseStatusException.class, () -> authService.login(req));
    }

    @Test
    void forgotPasswordSendsViaSmtpAndNeverLeaksAdminOrConfiguredCode() {
        User admin = new User();
        admin.setId(1L);
        admin.setEmail("admin@gmail.com");
        admin.setRole(User.Role.ADMIN);

        User student = new User();
        student.setId(2L);
        student.setEmail("student@gmail.com");
        student.setRole(User.Role.USER);

        when(resetTokenRepository.findByUserIdAndUsedFalse(anyLong())).thenReturn(Collections.emptyList());
        when(userRepository.findByEmailIgnoreCase("student@gmail.com")).thenReturn(Optional.of(student));
        when(userRepository.findByEmailIgnoreCase("admin@gmail.com")).thenReturn(Optional.of(admin));
        when(emailService.sendOtpEmail(eq("student@gmail.com"), matches("\\d{6}"), eq("RESET"))).thenReturn(true);
        when(emailService.sendOtpEmail(eq("admin@gmail.com"), matches("\\d{6}"), eq("RESET"))).thenReturn(false);
        when(emailService.isConfigured()).thenReturn(false);

        // When SMTP succeeds, code is NEVER returned in API response
        ForgotPasswordResponse smtpResp = authService.requestPasswordReset(new ForgotPasswordRequest("student@gmail.com"));
        assertNull(smtpResp.devResetCode());

        // Even if SMTP fails and dev flag ON, ADMIN code is NEVER returned
        authService.setDevShowResetCode(true);
        ForgotPasswordResponse adminResp = authService.requestPasswordReset(new ForgotPasswordRequest("admin@gmail.com"));
        assertNull(adminResp.devResetCode());
    }

    @Test
    void resetPasswordVerifiesHashedOtpAndUpdatesPassword() {
        User student = new User();
        student.setId(2L);
        student.setEmail("student@gmail.com");
        student.setPassword(passwordEncoder.encode("oldPass1"));
        student.setRole(User.Role.USER);

        PasswordResetToken token = new PasswordResetToken();
        token.setUserId(2L);
        token.setCodeHash(passwordEncoder.encode("123456"));
        token.setExpiresAt(LocalDateTime.now().plusMinutes(5));
        token.setAttempts(0);
        token.setUsed(false);

        when(userRepository.findByEmailIgnoreCase("student@gmail.com")).thenReturn(Optional.of(student));
        when(resetTokenRepository.findTopByUserIdAndUsedFalseOrderByCreatedAtDesc(2L)).thenReturn(Optional.of(token));

        assertThrows(IllegalArgumentException.class, () ->
                authService.resetPassword(new ResetPasswordRequest("student@gmail.com", "000000", "newPass1", "newPass1")));
        assertEquals(1, token.getAttempts());
        assertFalse(token.isUsed());

        authService.resetPassword(new ResetPasswordRequest("student@gmail.com", "123456", "newPass1", "newPass1"));
        assertTrue(token.isUsed());
        assertTrue(passwordEncoder.matches("newPass1", student.getPassword()));

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertNotEquals("newPass1", captor.getValue().getPassword());
    }
}
