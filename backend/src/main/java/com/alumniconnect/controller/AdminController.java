package com.alumniconnect.controller;

import com.alumniconnect.dto.AdminStatsResponse;
import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.UserResponse;
import com.alumniconnect.service.AdminService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/status")
    public ResponseEntity<ApiResponse<Boolean>> getStatus() {
        ApiResponse<Boolean> resp = adminService.isAdminConfigured();
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<AdminStatsResponse>> getStats() {
        ApiResponse<AdminStatsResponse> resp = adminService.getStats();
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAllUsers() {
        ApiResponse<List<UserResponse>> resp = adminService.getAllUsers();
        return ResponseEntity.ok(resp);
    }

    @DeleteMapping("/users/{userId}")
    public ResponseEntity<ApiResponse<String>> deleteUser(@PathVariable Long userId) {
        ApiResponse<String> resp = adminService.deleteUser(userId);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @DeleteMapping("/posts/{postId}")
    public ResponseEntity<ApiResponse<String>> deletePost(@PathVariable Long postId) {
        ApiResponse<String> resp = adminService.deletePost(postId);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    // ==========================================
    // 🎓 ALUMNI VERIFICATION WORKFLOW
    // ==========================================
    @GetMapping("/alumni/pending")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getPendingAlumni() {
        return ResponseEntity.ok(adminService.getPendingAlumni());
    }

    @PostMapping("/alumni/{userId}/approve")
    public ResponseEntity<ApiResponse<UserResponse>> approveAlumni(@PathVariable Long userId) {
        ApiResponse<UserResponse> resp = adminService.approveAlumni(userId);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/alumni/{userId}/reject")
    public ResponseEntity<ApiResponse<UserResponse>> rejectAlumni(@PathVariable Long userId) {
        ApiResponse<UserResponse> resp = adminService.rejectAlumni(userId);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    // ==========================================
    // 🏛️ COLLEGE APPROVAL WORKFLOW
    // ==========================================
    @GetMapping("/colleges/pending")
    public ResponseEntity<ApiResponse<List<com.alumniconnect.model.CollegeRequest>>> getPendingColleges() {
        return ResponseEntity.ok(adminService.getPendingCollegeRequests());
    }

    @PostMapping("/colleges/{requestId}/approve")
    public ResponseEntity<ApiResponse<com.alumniconnect.model.College>> approveCollege(@PathVariable Long requestId) {
        ApiResponse<com.alumniconnect.model.College> resp = adminService.approveCollegeRequest(requestId);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/colleges/{requestId}/reject")
    public ResponseEntity<ApiResponse<String>> rejectCollege(@PathVariable Long requestId) {
        ApiResponse<String> resp = adminService.rejectCollegeRequest(requestId);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }
}
