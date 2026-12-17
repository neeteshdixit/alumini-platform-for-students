package com.alumniconnect.service;

import com.alumniconnect.dto.AdminStatsResponse;
import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.UserResponse;
import com.alumniconnect.model.College;
import com.alumniconnect.model.CollegeRequest;
import com.alumniconnect.model.User;
import com.alumniconnect.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final PostLikeRepository postLikeRepository;
    private final PostCommentRepository postCommentRepository;
    private final ConnectionRepository connectionRepository;
    private final ExperienceRepository experienceRepository;
    private final CollegeRepository collegeRepository;
    private final CollegeRequestRepository collegeRequestRepository;
    private final MessageRepository messageRepository;
    private final FollowRepository followRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationPreferenceRepository notificationPreferenceRepository;
    private final PostAttachmentRepository postAttachmentRepository;
    private final TrustedDeviceRepository trustedDeviceRepository;
    private final RefreshSessionRepository refreshSessionRepository;

    public AdminService(UserRepository userRepository,
                        PostRepository postRepository,
                        PostLikeRepository postLikeRepository,
                        PostCommentRepository postCommentRepository,
                        ConnectionRepository connectionRepository,
                        ExperienceRepository experienceRepository,
                        CollegeRepository collegeRepository,
                        CollegeRequestRepository collegeRequestRepository,
                        MessageRepository messageRepository,
                        FollowRepository followRepository,
                        NotificationRepository notificationRepository,
                        NotificationPreferenceRepository notificationPreferenceRepository,
                        PostAttachmentRepository postAttachmentRepository,
                        TrustedDeviceRepository trustedDeviceRepository,
                        RefreshSessionRepository refreshSessionRepository) {
        this.userRepository = userRepository;
        this.postRepository = postRepository;
        this.postLikeRepository = postLikeRepository;
        this.postCommentRepository = postCommentRepository;
        this.connectionRepository = connectionRepository;
        this.experienceRepository = experienceRepository;
        this.collegeRepository = collegeRepository;
        this.collegeRequestRepository = collegeRequestRepository;
        this.messageRepository = messageRepository;
        this.followRepository = followRepository;
        this.notificationRepository = notificationRepository;
        this.notificationPreferenceRepository = notificationPreferenceRepository;
        this.postAttachmentRepository = postAttachmentRepository;
        this.trustedDeviceRepository = trustedDeviceRepository;
        this.refreshSessionRepository = refreshSessionRepository;
    }

    public ApiResponse<AdminStatsResponse> getStats() {
        AdminStatsResponse stats = new AdminStatsResponse();
        stats.setTotalUsers(userRepository.count());
        stats.setTotalStudents(userRepository.countByRole("STUDENT"));
        stats.setTotalAlumni(userRepository.countByRole("ALUMNI"));
        stats.setTotalPosts(postRepository.count());
        stats.setTotalConnections(connectionRepository.count());

        boolean hasAdmin = userRepository.existsByRole("ADMIN");
        stats.setAdminExists(hasAdmin);

        if (hasAdmin) {
            Optional<User> adminOpt = userRepository.findAll().stream()
                    .filter(u -> "ADMIN".equalsIgnoreCase(u.getRole()))
                    .findFirst();
            adminOpt.ifPresent(u -> stats.setAdminEmail(u.getEmail()));
        }

        return ApiResponse.success("Admin stats loaded.", stats);
    }

    public ApiResponse<Boolean> isAdminConfigured() {
        boolean exists = userRepository.existsByRole("ADMIN");
        return ApiResponse.success(exists ? "Admin is registered." : "No Admin registered yet.", exists);
    }

    public ApiResponse<List<UserResponse>> getAllUsers() {
        List<User> users = userRepository.findAll();
        List<UserResponse> responses = users.stream()
                .map(UserResponse::fromUser)
                .collect(Collectors.toList());
        return ApiResponse.success("All users retrieved.", responses);
    }

    // ==========================================
    // 🎓 ALUMNI VERIFICATION WORKFLOW
    // ==========================================
    public ApiResponse<List<UserResponse>> getPendingAlumni() {
        List<User> list = userRepository.findAll().stream()
                .filter(u -> "ALUMNI".equalsIgnoreCase(u.getRole()) && (u.getAlumniVerified() == null || !u.getAlumniVerified()))
                .collect(Collectors.toList());
        return ApiResponse.success("Pending alumni verifications retrieved.", list.stream().map(UserResponse::fromUser).collect(Collectors.toList()));
    }

    public ApiResponse<UserResponse> approveAlumni(Long userId) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ApiResponse.error("User not found.");
        }
        User user = userOpt.get();
        user.setAlumniVerified(true);
        User saved = userRepository.save(user);
        return ApiResponse.success("Alumnus " + saved.getFullName() + " has been officially VERIFIED by Admin!", UserResponse.fromUser(saved));
    }

    public ApiResponse<UserResponse> rejectAlumni(Long userId) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ApiResponse.error("User not found.");
        }
        User user = userOpt.get();
        user.setAlumniVerified(false);
        user.setRole("STUDENT"); // Revert to student if proof rejected
        User saved = userRepository.save(user);
        return ApiResponse.success("Alumni status declined. Reverted to student.", UserResponse.fromUser(saved));
    }

    // ==========================================
    // 🏛️ COLLEGE APPROVAL WORKFLOW
    // ==========================================
    public ApiResponse<List<CollegeRequest>> getPendingCollegeRequests() {
        List<CollegeRequest> list = collegeRequestRepository.findByStatusOrderByCreatedAtDesc("PENDING");
        return ApiResponse.success("Pending college requests retrieved.", list);
    }

    public ApiResponse<College> approveCollegeRequest(Long requestId) {
        Optional<CollegeRequest> reqOpt = collegeRequestRepository.findById(requestId);
        if (reqOpt.isEmpty()) {
            return ApiResponse.error("College request not found.");
        }
        CollegeRequest req = reqOpt.get();
        req.setStatus("APPROVED");
        collegeRequestRepository.save(req);

        // Add to active colleges list if not existing
        if (!collegeRepository.existsByNameIgnoreCase(req.getCollegeName())) {
            College college = new College(req.getCollegeName(), req.getState(), req.getCity());
            College savedCollege = collegeRepository.save(college);
            return ApiResponse.success("College '" + savedCollege.getName() + "' approved and added to active campus directory!", savedCollege);
        }

        return ApiResponse.success("College request approved.", null);
    }

    public ApiResponse<String> rejectCollegeRequest(Long requestId) {
        Optional<CollegeRequest> reqOpt = collegeRequestRepository.findById(requestId);
        if (reqOpt.isEmpty()) {
            return ApiResponse.error("College request not found.");
        }
        CollegeRequest req = reqOpt.get();
        req.setStatus("REJECTED");
        collegeRequestRepository.save(req);
        return ApiResponse.success("College request declined.", null);
    }

    @Transactional
    public ApiResponse<String> deleteUser(Long userId) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ApiResponse.error("User not found.");
        }
        User user = userOpt.get();
        if ("ADMIN".equalsIgnoreCase(user.getRole())) {
            return ApiResponse.error("Security Restriction: You cannot delete the Super Admin account!");
        }

        purgeUserAndRelatedData(user);
        return ApiResponse.success("User " + user.getFullName() + " (" + user.getEmail() + ") deleted successfully.", null);
    }

    @Transactional
    public void purgeUserAndRelatedData(User user) {
        Long userId = user.getId();
        experienceRepository.deleteAll(experienceRepository.findByUserIdOrderByCreatedAtDesc(userId));
        postLikeRepository.deleteByUserId(userId);
        postCommentRepository.deleteByUserId(userId);
        for (com.alumniconnect.model.Post p : postRepository.findByAuthorIdOrderByCreatedAtDesc(userId)) {
            postRepository.clearOriginalPostReferences(p.getId());
            postLikeRepository.deleteByPostId(p.getId());
            postCommentRepository.deleteByPostId(p.getId());
            postAttachmentRepository.deleteByPostId(p.getId());
            postRepository.delete(p);
        }
        messageRepository.deleteAllByUserId(userId);
        connectionRepository.deleteAllByUserId(userId);
        followRepository.deleteAllByUserId(userId);
        notificationRepository.deleteAllByUserId(userId);
        notificationPreferenceRepository.deleteByUserId(userId);
        refreshSessionRepository.deleteAllByUserId(userId);
        trustedDeviceRepository.deleteAllByUserId(userId);
        userRepository.delete(user);
    }

    @Transactional
    public ApiResponse<String> deletePost(Long postId) {
        if (!postRepository.existsById(postId)) {
            return ApiResponse.error("Post not found.");
        }
        postRepository.clearOriginalPostReferences(postId);
        postLikeRepository.deleteByPostId(postId);
        postCommentRepository.deleteByPostId(postId);
        postAttachmentRepository.deleteByPostId(postId);
        postRepository.deleteById(postId);
        return ApiResponse.success("Post deleted by Admin.", null);
    }
}
