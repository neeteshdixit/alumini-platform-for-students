package com.alumniconnect.controller;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.ExperienceDto;
import com.alumniconnect.dto.ProfileUpdateRequest;
import com.alumniconnect.dto.UserResponse;
import com.alumniconnect.service.ProfileService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<List<UserResponse>>> searchUsers(
            @RequestParam(value = "q", defaultValue = "") String query,
            @RequestParam(value = "viewerId", required = false) Long viewerId,
            @RequestParam(value = "role", defaultValue = "ALL") String role,
            @RequestParam(value = "college", defaultValue = "") String college) {
        return ResponseEntity.ok(profileService.searchUsers(query, viewerId, role, college));
    }

    @GetMapping("/{userId}")
    public ResponseEntity<ApiResponse<UserResponse>> getProfile(@PathVariable Long userId) {
        ApiResponse<UserResponse> resp = profileService.getProfile(userId);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/{userId}/full")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getFullProfile(
            @PathVariable Long userId,
            @RequestParam(value = "viewerId", required = false) Long viewerId) {
        ApiResponse<Map<String, Object>> resp = profileService.getFullProfile(userId, viewerId);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @PutMapping("/{userId}")
    public ResponseEntity<ApiResponse<UserResponse>> updateProfile(
            @PathVariable Long userId,
            @RequestBody ProfileUpdateRequest request) {
        ApiResponse<UserResponse> resp = profileService.updateProfile(userId, request);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/{userId}/experience")
    public ResponseEntity<ApiResponse<ExperienceDto>> addExperience(
            @PathVariable Long userId,
            @RequestBody ExperienceDto dto) {
        ApiResponse<ExperienceDto> resp = profileService.addExperience(userId, dto);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/{userId}/experience")
    public ResponseEntity<ApiResponse<List<ExperienceDto>>> getExperiences(@PathVariable Long userId) {
        return ResponseEntity.ok(profileService.getExperiences(userId));
    }

    @DeleteMapping("/{userId}/experience/{experienceId}")
    public ResponseEntity<ApiResponse<String>> deleteExperience(
            @PathVariable Long userId,
            @PathVariable Long experienceId) {
        ApiResponse<String> resp = profileService.deleteExperience(experienceId, userId);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/{userId}/suggestions")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getCollegeSuggestions(@PathVariable Long userId) {
        return ResponseEntity.ok(profileService.getCollegeSuggestions(userId));
    }
}
