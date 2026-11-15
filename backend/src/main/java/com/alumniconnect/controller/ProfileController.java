package com.alumniconnect.controller;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.ExperienceDto;
import com.alumniconnect.dto.ProfileUpdateRequest;
import com.alumniconnect.dto.UserResponse;
import com.alumniconnect.service.ProfileService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping("/{userId}")
    public ResponseEntity<ApiResponse<UserResponse>> getProfile(@PathVariable Long userId) {
        ApiResponse<UserResponse> resp = profileService.getProfile(userId);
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
        ApiResponse<List<ExperienceDto>> resp = profileService.getExperiences(userId);
        return ResponseEntity.ok(resp);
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
        ApiResponse<List<UserResponse>> resp = profileService.getCollegeSuggestions(userId);
        return ResponseEntity.ok(resp);
    }
}
