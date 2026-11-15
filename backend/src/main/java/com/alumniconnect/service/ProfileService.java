package com.alumniconnect.service;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.ExperienceDto;
import com.alumniconnect.dto.ProfileUpdateRequest;
import com.alumniconnect.dto.UserResponse;
import com.alumniconnect.model.Experience;
import com.alumniconnect.model.User;
import com.alumniconnect.repository.ExperienceRepository;
import com.alumniconnect.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ProfileService {

    private final UserRepository userRepository;
    private final ExperienceRepository experienceRepository;

    public ProfileService(UserRepository userRepository, ExperienceRepository experienceRepository) {
        this.userRepository = userRepository;
        this.experienceRepository = experienceRepository;
    }

    public ApiResponse<UserResponse> getProfile(Long userId) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ApiResponse.error("User not found.");
        }
        return ApiResponse.success("Profile retrieved.", UserResponse.fromUser(userOpt.get()));
    }

    public ApiResponse<UserResponse> updateProfile(Long userId, ProfileUpdateRequest request) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ApiResponse.error("User not found.");
        }
        User user = userOpt.get();

        if (request.getFullName() != null && !request.getFullName().isBlank()) {
            user.setFullName(request.getFullName().trim());
        }
        if (request.getBio() != null) {
            user.setBio(request.getBio().trim());
        }
        if (request.getProfilePicture() != null && !request.getProfilePicture().isBlank()) {
            user.setProfilePicture(request.getProfilePicture().trim());
        }
        if (request.getCollege() != null && !request.getCollege().isBlank()) {
            user.setCollege(request.getCollege().trim());
        }
        if (request.getCompany() != null) {
            user.setCompany(request.getCompany().trim());
        }
        if (request.getDesignation() != null) {
            user.setDesignation(request.getDesignation().trim());
        }
        if (request.getBranch() != null) {
            user.setBranch(request.getBranch().trim());
        }
        if (request.getRollNumber() != null) {
            user.setRollNumber(request.getRollNumber().trim());
        }
        if (request.getBatchStart() != null) {
            user.setBatchStart(request.getBatchStart().trim());
        }
        if (request.getBatchEnd() != null) {
            user.setBatchEnd(request.getBatchEnd().trim());
        }
        if (request.getBatchStart() != null && !request.getBatchStart().isBlank() &&
            request.getBatchEnd() != null && !request.getBatchEnd().isBlank()) {
            user.setBatch(request.getBatchStart().trim() + " - " + request.getBatchEnd().trim());
        } else if (request.getBatch() != null) {
            user.setBatch(request.getBatch().trim());
        }
        if (request.getVerificationDocumentUrl() != null) {
            user.setVerificationDocumentUrl(request.getVerificationDocumentUrl().trim());
        }

        User updated = userRepository.save(user);
        return ApiResponse.success("Profile updated successfully!", UserResponse.fromUser(updated));
    }

    public ApiResponse<ExperienceDto> addExperience(Long userId, ExperienceDto dto) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ApiResponse.error("User not found.");
        }
        if (dto.getTitle() == null || dto.getTitle().isBlank()) {
            return ApiResponse.error("Title / Role is required.");
        }
        if (dto.getCompany() == null || dto.getCompany().isBlank()) {
            return ApiResponse.error("Company name is required.");
        }

        Experience exp = new Experience();
        exp.setUser(userOpt.get());
        exp.setTitle(dto.getTitle().trim());
        exp.setCompany(dto.getCompany().trim());
        exp.setLocation(dto.getLocation());
        exp.setStartDate(dto.getStartDate());
        exp.setEndDate(dto.getEndDate());
        exp.setCurrentlyWorking(dto.getCurrentlyWorking() != null && dto.getCurrentlyWorking());
        exp.setDescription(dto.getDescription());

        Experience saved = experienceRepository.save(exp);
        return ApiResponse.success("Experience added successfully!", ExperienceDto.fromEntity(saved));
    }

    public ApiResponse<List<ExperienceDto>> getExperiences(Long userId) {
        List<Experience> list = experienceRepository.findByUserIdOrderByCreatedAtDesc(userId);
        List<ExperienceDto> dtos = list.stream().map(ExperienceDto::fromEntity).collect(Collectors.toList());
        return ApiResponse.success("Experiences retrieved.", dtos);
    }

    public ApiResponse<String> deleteExperience(Long experienceId, Long userId) {
        Optional<Experience> expOpt = experienceRepository.findById(experienceId);
        if (expOpt.isEmpty()) {
            return ApiResponse.error("Experience not found.");
        }
        Experience exp = expOpt.get();
        if (!exp.getUser().getId().equals(userId)) {
            return ApiResponse.error("Unauthorized: Cannot delete experience of another user.");
        }
        experienceRepository.delete(exp);
        return ApiResponse.success("Experience deleted successfully.", null);
    }

    public ApiResponse<List<UserResponse>> getCollegeSuggestions(Long userId) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ApiResponse.error("User not found.");
        }
        User currentUser = userOpt.get();
        String userCollege = currentUser.getCollege();

        List<User> peers = new ArrayList<>();
        if (userCollege != null && !userCollege.isBlank()) {
            peers = userRepository.findByCollegeIgnoreCaseAndIdNot(userCollege, userId);
        }

        // If no same-college peers, fallback to other users across platform
        if (peers.isEmpty()) {
            peers = userRepository.findAllByIdNot(userId);
        }

        List<UserResponse> responses = peers.stream()
                .map(UserResponse::fromUser)
                .collect(Collectors.toList());

        return ApiResponse.success("College peer suggestions retrieved.", responses);
    }
}
