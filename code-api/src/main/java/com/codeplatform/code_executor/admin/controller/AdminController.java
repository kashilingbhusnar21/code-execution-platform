package com.codeplatform.code_executor.admin.controller;

import com.codeplatform.code_executor.admin.dto.AdminDTOs.*;
import com.codeplatform.code_executor.admin.service.AdminService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "*")
public class AdminController {

    @Autowired
    private AdminService adminService;

    @GetMapping("/overview")
    public ResponseEntity<OverviewDTO> getOverview() {
        return ResponseEntity.ok(adminService.getOverview());
    }

    @GetMapping("/users")
    public ResponseEntity<List<UserRowDTO>> getUsers(
            @RequestParam(required = false, defaultValue = "") String search) {
        return ResponseEntity.ok(adminService.getUsers(search));
    }

    @GetMapping("/submissions")
    public ResponseEntity<List<SubmissionRowDTO>> getSubmissions(
            @RequestParam(required = false, defaultValue = "") String status,
            @RequestParam(required = false, defaultValue = "") String language,
            @RequestParam(required = false, defaultValue = "100") int limit) {
        return ResponseEntity.ok(adminService.getRecentSubmissions(status, language, limit));
    }

    @GetMapping("/problems/health")
    public ResponseEntity<List<ProblemHealthRowDTO>> getProblemHealth() {
        return ResponseEntity.ok(adminService.getProblemHealth());
    }

    @DeleteMapping("/users/{userId}")
    public ResponseEntity<?> deleteUser(@PathVariable Long userId, HttpServletRequest request) {
        Long adminId = (Long) request.getAttribute("userId");
        adminService.deleteUser(userId, adminId);
        return ResponseEntity.ok(Map.of("message", "User deleted successfully."));
    }
}
