package com.codeplatform.code_executor.service;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.util.Properties;

/**
 * Lightweight Gmail SMTP sender for signup verification & password reset OTPs.
 * Configures JavaMailSenderImpl on demand so the app still starts cleanly when MAIL_* env vars are unset.
 */
@Service
public class EmailService {

    private static final Logger logger = LoggerFactory.getLogger(EmailService.class);

    @Value("${mail.smtp.host:smtp.gmail.com}")
    private String smtpHost;

    @Value("${mail.smtp.port:587}")
    private int smtpPort;

    @Value("${mail.username:}")
    private String mailUsername;

    @Value("${mail.password:}")
    private String mailPassword;

    public boolean isConfigured() {
        return mailUsername != null && !mailUsername.isBlank()
                && mailPassword != null && !sanitizePassword(mailPassword).isEmpty();
    }

    static String sanitizePassword(String raw) {
        return raw == null ? "" : raw.replaceAll("\\s+", "");
    }

    public boolean sendOtpEmail(String toEmail, String otpCode, String purpose) {
        if (!isConfigured()) {
            logger.warn("EmailService not configured (MAIL_USERNAME / MAIL_PASSWORD missing). Skipping {} email.", purpose);
            return false;
        }

        boolean isSignup = "SIGNUP".equalsIgnoreCase(purpose);
        String subject = isSignup
                ? "CodeArena — Verify Your Email"
                : "CodeArena — Password Reset Code";
        String headline = isSignup
                ? "Verify your email to create your CodeArena account"
                : "Reset your CodeArena password";
        String description = isSignup
                ? "Use this 6-digit verification code to complete your registration. It expires in 10 minutes."
                : "Use this 6-digit code to set a new password. It expires in 10 minutes.";

        String plainText = headline + "\n\n"
                + "Your OTP code: " + otpCode + "\n\n"
                + description + "\n\n"
                + "If you did not request this, you can safely ignore this email.\n"
                + "— CodeArena";

        String html = "<div style='font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#0f172a;color:#e2e8f0;border-radius:16px;border:1px solid #1e293b;'>"
                + "<h2 style='margin:0 0 8px;color:#38bdf8;'>CodeArena</h2>"
                + "<p style='margin:0 0 16px;font-size:15px;color:#f1f5f9;font-weight:bold;'>" + headline + "</p>"
                + "<p style='margin:0 0 20px;font-size:13px;color:#94a3b8;line-height:1.5;'>" + description + "</p>"
                + "<div style='text-align:center;padding:16px;background:#1e293b;border-radius:12px;border:1px solid #334155;margin-bottom:20px;'>"
                + "<span style='font-family:monospace;font-size:28px;font-weight:bold;letter-spacing:8px;color:#38bdf8;'>" + otpCode + "</span>"
                + "</div>"
                + "<p style='margin:0;font-size:11px;color:#64748b;'>If you did not request this code, ignore this email. Never share your OTP with anyone.</p>"
                + "</div>";

        try {
            JavaMailSenderImpl sender = buildSender();
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(mailUsername.trim(), "CodeArena");
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(plainText, html);
            sender.send(message);
            logger.info("Sent {} OTP email via SMTP host={}:{}", purpose, smtpHost, smtpPort);
            return true;
        } catch (Exception e) {
            logger.error("Failed to send {} OTP email: {}", purpose, e.getMessage());
            return false;
        }
    }

    private JavaMailSenderImpl buildSender() {
        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        sender.setHost(smtpHost);
        sender.setPort(smtpPort);
        sender.setUsername(mailUsername.trim());
        sender.setPassword(sanitizePassword(mailPassword));

        Properties props = sender.getJavaMailProperties();
        props.put("mail.transport.protocol", "smtp");
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.starttls.enable", "true");
        props.put("mail.smtp.starttls.required", "true");
        props.put("mail.smtp.connectiontimeout", "8000");
        props.put("mail.smtp.timeout", "8000");
        props.put("mail.smtp.writetimeout", "8000");
        return sender;
    }
}
