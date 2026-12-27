package com.codeplatform.code_executor.admin;

import com.codeplatform.code_executor.admin.dto.AdminDTOs.OverviewDTO;
import com.codeplatform.code_executor.admin.dto.AdminDTOs.ProblemHealthRowDTO;
import com.codeplatform.code_executor.admin.dto.AdminDTOs.UserRowDTO;
import com.codeplatform.code_executor.admin.service.AdminService;
import com.codeplatform.code_executor.company.repository.CompanyRepository;
import com.codeplatform.code_executor.entity.Problem;
import com.codeplatform.code_executor.entity.Problem.Difficulty;
import com.codeplatform.code_executor.entity.Submission;
import com.codeplatform.code_executor.entity.SubmissionStatus;
import com.codeplatform.code_executor.entity.User;
import com.codeplatform.code_executor.leaderboard.repository.ProblemSolvedRepository;
import com.codeplatform.code_executor.mocktest.repository.MockAttemptRepository;
import com.codeplatform.code_executor.pattern.repository.DsaPatternRepository;
import com.codeplatform.code_executor.repository.EmailVerificationTokenRepository;
import com.codeplatform.code_executor.repository.PasswordResetTokenRepository;
import com.codeplatform.code_executor.repository.ProblemRepository;
import com.codeplatform.code_executor.repository.SubmissionRepository;
import com.codeplatform.code_executor.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private SubmissionRepository submissionRepository;
    @Mock private ProblemRepository problemRepository;
    @Mock private CompanyRepository companyRepository;
    @Mock private DsaPatternRepository patternRepository;
    @Mock private ProblemSolvedRepository problemSolvedRepository;
    @Mock private MockAttemptRepository mockAttemptRepository;
    @Mock private PasswordResetTokenRepository passwordResetTokenRepository;
    @Mock private EmailVerificationTokenRepository emailVerificationTokenRepository;

    @InjectMocks private AdminService adminService;

    @Test
    void computesOverviewAndProblemHealthAccurately() {
        User u = new User();
        u.setId(1L);
        u.setUsername("alice");
        u.setEmail("alice@test.com");
        u.setPassword("secret-hash");
        u.setRole(User.Role.USER);
        u.setCreatedAt(LocalDateTime.now());

        Problem p = new Problem();
        p.setId(10L);
        p.setTitle("Two Sum");
        p.setDifficulty(Difficulty.EASY);

        Submission s1 = new Submission(1L, "java", "k1", "", SubmissionStatus.ACCEPTED, 120L);
        s1.setProblemId(10L);
        s1.setCreatedAt(LocalDateTime.now());

        Submission s2 = new Submission(1L, "python", "k2", "", SubmissionStatus.WRONG_ANSWER, 80L);
        s2.setProblemId(10L);
        s2.setCreatedAt(LocalDateTime.now());

        when(userRepository.findAll()).thenReturn(List.of(u));
        when(submissionRepository.findAll()).thenReturn(List.of(s1, s2));
        when(problemRepository.count()).thenReturn(140L);
        when(companyRepository.count()).thenReturn(37L);
        when(patternRepository.count()).thenReturn(22L);
        when(problemRepository.findAll()).thenReturn(List.of(p));

        OverviewDTO ov = adminService.getOverview();
        assertEquals(1, ov.totalUsers());
        assertEquals(2, ov.totalSubmissions());
        assertEquals(1, ov.acceptedCount());
        assertEquals(50.0, ov.acceptanceRate());
        assertEquals(1L, ov.languageBreakdown().get("java"));
        assertEquals(1L, ov.languageBreakdown().get("python"));

        List<UserRowDTO> rows = adminService.getUsers("ali");
        assertEquals(1, rows.size());
        assertEquals(1, rows.get(0).solvedCount());
        assertEquals(50.0, rows.get(0).accuracyPercent());

        List<ProblemHealthRowDTO> health = adminService.getProblemHealth();
        assertEquals(1, health.size());
        assertEquals(2, health.get(0).attempts());
        assertEquals("WRONG_ANSWER", health.get(0).topFailureStatus());
        assertEquals(100L, health.get(0).avgExecutionTimeMs());
    }

    @Test
    void deleteUserBlocksSelfAndAdminsAndCascadesForRegularUser() {
        User admin = new User();
        admin.setId(1L);
        admin.setRole(User.Role.ADMIN);

        User fake = new User();
        fake.setId(5L);
        fake.setEmail("fake@gmail.com");
        fake.setRole(User.Role.USER);

        // Cannot delete self
        assertThrows(ResponseStatusException.class, () -> adminService.deleteUser(1L, 1L));

        // Cannot delete another admin
        when(userRepository.findById(2L)).thenReturn(Optional.of(admin));
        assertThrows(ResponseStatusException.class, () -> adminService.deleteUser(2L, 1L));

        // Cascades cleanly for regular user
        when(userRepository.findById(5L)).thenReturn(Optional.of(fake));
        adminService.deleteUser(5L, 1L);

        verify(submissionRepository).deleteByUserId(5L);
        verify(problemSolvedRepository).deleteByUserId(5L);
        verify(mockAttemptRepository).deleteByUserId(5L);
        verify(passwordResetTokenRepository).deleteByUserId(5L);
        verify(emailVerificationTokenRepository).deleteByEmail("fake@gmail.com");
        verify(userRepository).delete(fake);
    }
}
