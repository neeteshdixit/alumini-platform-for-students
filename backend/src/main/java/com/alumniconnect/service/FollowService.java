package com.alumniconnect.service;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.UserResponse;
import com.alumniconnect.model.Follow;
import com.alumniconnect.model.User;
import com.alumniconnect.repository.FollowRepository;
import com.alumniconnect.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class FollowService {

    private final FollowRepository followRepository;
    private final UserRepository userRepository;

    public FollowService(FollowRepository followRepository, UserRepository userRepository) {
        this.followRepository = followRepository;
        this.userRepository = userRepository;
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

        Optional<Follow> existingOpt = followRepository.findByFollowerIdAndFollowingId(followerId, followingId);
        boolean isNowFollowing;

        if (existingOpt.isPresent()) {
            followRepository.delete(existingOpt.get());
            isNowFollowing = false;
        } else {
            followRepository.save(new Follow(followerOpt.get(), targetOpt.get()));
            isNowFollowing = true;
        }

        long followersCount = followRepository.countByFollowingId(followingId);
        String msg = isNowFollowing
                ? "You are now following " + targetOpt.get().getFullName() + "! You'll get email alerts for their new posts."
                : "Unfollowed " + targetOpt.get().getFullName() + ".";

        return ApiResponse.success(msg, Map.of(
                "following", isNowFollowing,
                "followersCount", followersCount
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
}
