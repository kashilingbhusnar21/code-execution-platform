package com.codeplatform.code_executor.admin.config;

import com.codeplatform.code_executor.entity.User;
import com.codeplatform.code_executor.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

@Component
@Order(100)
public class AdminInitializer implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(AdminInitializer.class);

    @Autowired
    private UserRepository userRepository;

    @Value("${admin.email:}")
    private String adminEmailsConfig;

    @Override
    public void run(String... args) {
        // Normalize any pre-existing users with null role to USER
        for (User u : userRepository.findAll()) {
            if (u.getRole() == null) {
                u.setRole(User.Role.USER);
                userRepository.save(u);
            }
        }

        if (adminEmailsConfig == null || adminEmailsConfig.isBlank()) {
            logger.info("ADMIN_EMAIL not set; skipping admin bootstrap.");
            return;
        }

        Set<String> emails = Arrays.stream(adminEmailsConfig.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .map(String::toLowerCase)
                .collect(Collectors.toSet());

        for (String email : emails) {
            userRepository.findByEmailIgnoreCase(email).ifPresentOrElse(
                    user -> {
                        if (user.getRole() != User.Role.ADMIN) {
                            user.setRole(User.Role.ADMIN);
                            userRepository.save(user);
                            logger.info("Promoted user id={} to ADMIN role.", user.getId());
                        }
                    },
                    () -> logger.info("Configured ADMIN_EMAIL '{}' not registered yet.", email)
            );
        }
    }
}
