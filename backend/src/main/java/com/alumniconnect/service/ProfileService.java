package com.alumniconnect.service;

import com.alumniconnect.dto.*;
import com.alumniconnect.model.*;
import com.alumniconnect.repository.*;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class ProfileService {

    private final UserRepository userRepository;
    private final ExperienceRepository experienceRepository;
    private final ConnectionRepository connectionRepository;
    private final FollowRepository followRepository;
    private final PostRepository postRepository;
    private final PostLikeRepository postLikeRepository;
    private final PostCommentRepository postCommentRepository;

    public ProfileService(UserRepository userRepository,
                          ExperienceRepository experienceRepository,
                          ConnectionRepository connectionRepository,
                          FollowRepository followRepository,
                          PostRepository postRepository,
                          PostLikeRepository postLikeRepository,
                          PostCommentRepository postCommentRepository) {
        this.userRepository = userRepository;
        this.experienceRepository = experienceRepository;
        this.connectionRepository = connectionRepository;
        this.followRepository = followRepository;
        this.postRepository = postRepository;
        this.postLikeRepository = postLikeRepository;
        this.postCommentRepository = postCommentRepository;
    }

    public ApiResponse<UserResponse> getProfile(Long userId) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ApiResponse.error("User not found.");
        }
        return ApiResponse.success("Profile retrieved.", UserResponse.fromUser(userOpt.get()));
    }

    public ApiResponse<Map<String, Object>> getFullProfile(Long targetUserId, Long viewerId) {
        Optional<User> userOpt = userRepository.findById(targetUserId);
        if (userOpt.isEmpty()) {
            return ApiResponse.error("User not found.");
        }
        User target = userOpt.get();

        long connectionsCount = connectionRepository.countActiveConnectionsForUser(targetUserId);
        long followersCount = followRepository.countByFollowingId(targetUserId);
        long followingCount = followRepository.countByFollowerId(targetUserId);
        long postsCount = postRepository.countByAuthorId(targetUserId);

        List<ExperienceDto> experiences = experienceRepository.findByUserIdOrderByCreatedAtDesc(targetUserId)
                .stream()
                .map(ExperienceDto::fromEntity)
                .collect(Collectors.toList());

        List<PostResponse> posts = postRepository.findByAuthorIdOrderByCreatedAtDesc(targetUserId)
                .stream()
                .map(p -> {
                    boolean liked = viewerId != null && postLikeRepository.existsByPostIdAndUserId(p.getId(), viewerId);
                    PostResponse dto = PostResponse.fromEntity(p, liked);
                    dto.setComments(postCommentRepository.findByPostIdOrderByCreatedAtAsc(p.getId())
                            .stream().map(CommentResponse::fromEntity).collect(Collectors.toList()));
                    return dto;
                })
                .collect(Collectors.toList());

        String connectionStatus = "NONE";
        Long connectionRequestId = null;
        boolean isFollowing = false;

        if (viewerId != null) {
            if (viewerId.equals(targetUserId)) {
                connectionStatus = "SELF";
            } else {
                isFollowing = followRepository.existsByFollowerIdAndFollowingId(viewerId, targetUserId);
                Optional<Connection> connOpt = connectionRepository.findConnectionBetween(viewerId, targetUserId);
                if (connOpt.isPresent()) {
                    Connection conn = connOpt.get();
                    if ("ACCEPTED".equalsIgnoreCase(conn.getStatus())) {
                        connectionStatus = "ACCEPTED";
                    } else if ("PENDING".equalsIgnoreCase(conn.getStatus())) {
                        connectionStatus = conn.getSender().getId().equals(viewerId) ? "PENDING_SENT" : "PENDING_RECEIVED";
                        connectionRequestId = conn.getId();
                    }
                }
            }
        }

        Map<String, Object> completion = calculateProfileCompletion(target, experiences.size());

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("user", UserResponse.fromUser(target));
        payload.put("connectionsCount", connectionsCount);
        payload.put("followersCount", followersCount);
        payload.put("followingCount", followingCount);
        payload.put("postsCount", postsCount);
        payload.put("experiences", experiences);
        payload.put("posts", posts);
        payload.put("connectionStatus", connectionStatus);
        payload.put("connectionRequestId", connectionRequestId);
        payload.put("isFollowing", isFollowing);
        payload.put("profileCompletion", completion);

        return ApiResponse.success("Full profile retrieved.", payload);
    }

    private Map<String, Object> calculateProfileCompletion(User user, int expCount) {
        List<String> missing = new ArrayList<>();
        int total = 7;
        int filled = 0;

        if (user.getProfilePicture() != null && !user.getProfilePicture().isBlank()) filled++; else missing.add("Profile photo");
        if (user.getCoverImage() != null && !user.getCoverImage().isBlank()) filled++; else missing.add("Cover banner image");
        if (user.getHeadline() != null && !user.getHeadline().isBlank()) filled++; else missing.add("Headline");
        if (user.getBio() != null && !user.getBio().isBlank()) filled++; else missing.add("About / Bio");
        if (user.getSkills() != null && !user.getSkills().isBlank()) filled++; else missing.add("Skills");
        if (user.getEducation() != null && !user.getEducation().isBlank()) filled++; else missing.add("Education details");
        if (expCount > 0) filled++; else missing.add("Work or project experience");

        int percentage = (int) Math.round((filled * 100.0) / total);
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("percentage", percentage);
        map.put("filled", filled);
        map.put("total", total);
        map.put("missing", missing);
        return map;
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
        if (request.getProfilePicture() != null) {
            user.setProfilePicture(request.getProfilePicture().trim());
        }
        if (request.getCoverImage() != null) {
            user.setCoverImage(request.getCoverImage().trim());
        }
        if (request.getHeadline() != null) {
            user.setHeadline(request.getHeadline().trim());
        }
        if (request.getSkills() != null) {
            user.setSkills(request.getSkills().trim());
        }
        if (request.getEducation() != null) {
            user.setEducation(request.getEducation().trim());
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

        if (peers.isEmpty()) {
            peers = userRepository.findAllByIdNot(userId);
        }

        List<UserResponse> responses = peers.stream()
                .map(UserResponse::fromUser)
                .collect(Collectors.toList());

        return ApiResponse.success("College peer suggestions retrieved.", responses);
    }

    public ApiResponse<List<UserResponse>> searchUsers(String query, Long viewerId, String role, String college) {
        long excludeId = viewerId != null ? viewerId : -1L;
        List<User> users;
        if (query == null || query.trim().isBlank()) {
            users = userRepository.findAllByIdNot(excludeId);
        } else {
            users = userRepository.searchUsers(query.trim(), excludeId);
        }

        List<UserResponse> filtered = users.stream()
                .filter(u -> role == null || role.isBlank() || "ALL".equalsIgnoreCase(role) || u.getRole().equalsIgnoreCase(role))
                .filter(u -> college == null || college.isBlank() || (u.getCollege() != null && u.getCollege().toLowerCase().contains(college.trim().toLowerCase())))
                .map(UserResponse::fromUser)
                .collect(Collectors.toList());

        return ApiResponse.success("Search results retrieved.", filtered);
    }
}
