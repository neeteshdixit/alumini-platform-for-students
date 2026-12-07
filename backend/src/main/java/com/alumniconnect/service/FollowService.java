package com.alumniconnect.service;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.UserResponse;
import com.alumniconnect.model.Follow;
import com.alumniconnect.model.User;
import com.alumniconnect.repository.ConnectionRepository;
import com.alumniconnect.repository.FollowRepository;
import com.alumniconnect.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class FollowService {

    private final FollowRepository followRepository;
    private final UserRepository userRepository;
    private final ConnectionRepository connectionRepository;
    private final NotificationService notificationService;
    private final RealtimeEventService realtimeEventService;

    public FollowService(FollowRepository followRepository,
                         UserRepository userRepository,
                         ConnectionRepository connectionRepository,
                         NotificationService notificationService,
                         RealtimeEventService realtimeEventService) {
        this.followRepository = followRepository;
        this.userRepository = userRepository;
        this.connectionRepository = connectionRepository;
        this.notificationService = notificationService;
        this.realtimeEventService = realtimeEventService;
    }

    public ApiResponse<Map<String, Object>> toggleFollow(Long followerId, Long followingId) {
        if (followerId == null || followingId == null) {
            return ApiResponse.error("Follower and target user IDs are required.");
        }
        if (followerId.equals(followingId)) {
            return ApiResponse.error("You cannot follow yourself.");
        }

        Optional<User> followerOpt = userRepository.findById(followerId);
        Optional<User> targetOpt = userRepository.findById(followingId);
        if (followerOpt.isEmpty() || targetOpt.isEmpty()) {
            return ApiResponse.error("User not found.");
        }

        User follower = followerOpt.get();
        User target = targetOpt.get();

        Optional<Follow> existingOpt = followRepository.findByFollowerIdAndFollowingId(followerId, followingId);
        boolean isNowFollowing;

        if (existingOpt.isPresent()) {
            followRepository.delete(existingOpt.get());
            isNowFollowing = false;
        } else {
            followRepository.save(new Follow(follower, target));
            isNowFollowing = true;

            // Dispatch in-app notification + HTML email
            notificationService.createAndDispatch(
                    target,
                    follower,
                    "NEW_FOLLOW",
                    "FOLLOWERS",
                    follower.getFullName() + " started following you.",
                    follower.getFullName() + " from " + follower.getCollege() + " is now following your updates.",
                    follower.getId(),
                    "/profile/" + follower.getId(),
                    "👤 " + follower.getFullName() + " started following you on AlumniConnect!"
            );
        }

        long followersCount = followRepository.countByFollowingId(followingId);
        long followingCount = followRepository.countByFollowerId(followerId);

        realtimeEventService.sendToUser(followingId, "network-update", Map.of(
                "action", isNowFollowing ? "FOLLOWED" : "UNFOLLOWED",
                "followersCount", followersCount
        ));
        realtimeEventService.sendToUser(followerId, "network-update", Map.of(
                "action", isNowFollowing ? "FOLLOWED" : "UNFOLLOWED",
                "followingCount", followingCount
        ));

        String msg = isNowFollowing
                ? "You are now following " + target.getFullName() + "! You'll get email alerts for their new posts."
                : "Unfollowed " + target.getFullName() + ".";

        return ApiResponse.success(msg, Map.of(
                "following", isNowFollowing,
                "followersCount", followersCount,
                "followingCount", followingCount
        ));
    }

    public ApiResponse<List<Long>> getFollowingIds(Long userId) {
        List<Long> ids = followRepository.findByFollowerId(userId)
                .stream()
                .map(f -> f.getFollowing().getId())
                .collect(Collectors.toList());
        return ApiResponse.success("Following IDs retrieved.", ids);
    }

    public ApiResponse<List<UserResponse>> getFollowers(Long userId) {
        List<UserResponse> followers = followRepository.findByFollowingId(userId)
                .stream()
                .map(f -> UserResponse.fromUser(f.getFollower()))
                .collect(Collectors.toList());
        return ApiResponse.success("Followers retrieved.", followers);
    }

    public ApiResponse<List<UserResponse>> getFollowingUsers(Long userId) {
        List<UserResponse> following = followRepository.findByFollowerId(userId)
                .stream()
                .map(f -> UserResponse.fromUser(f.getFollowing()))
                .collect(Collectors.toList());
        return ApiResponse.success("Following users retrieved.", following);
    }

    public ApiResponse<Map<String, Long>> getCounts(Long userId) {
        Map<String, Long> counts = new LinkedHashMap<>();
        counts.put("followersCount", followRepository.countByFollowingId(userId));
        counts.put("followingCount", followRepository.countByFollowerId(userId));
        counts.put("connectionsCount", connectionRepository.countActiveConnectionsForUser(userId));
        return ApiResponse.success("Network counts retrieved.", counts);
    }
}
