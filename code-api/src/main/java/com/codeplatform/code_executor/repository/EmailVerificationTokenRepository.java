package com.codeplatform.code_executor.repository;

import com.codeplatform.code_executor.entity.EmailVerificationToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EmailVerificationTokenRepository extends JpaRepository<EmailVerificationToken, Long> {
    Optional<EmailVerificationToken> findTopByEmailAndUsedFalseOrderByCreatedAtDesc(String email);
    List<EmailVerificationToken> findByEmailAndUsedFalse(String email);
    void deleteByEmail(String email);
}
