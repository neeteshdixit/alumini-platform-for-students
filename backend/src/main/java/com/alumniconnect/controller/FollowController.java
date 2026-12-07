package com.alumniconnect.controller;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.UserResponse;
import com.alumniconnect.service.FollowService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/follows")
public class FollowController {

    private final FollowService followService;

    public FollowController(FollowService followService) {
        this.followService = followService;
    }

    @PostMapping("/toggle")
    public ResponseEntity<ApiResponse<Map<String, Object>>> toggleFollow(
            @RequestParam("followerId") Long followerId,
            @RequestParam("followingId") Long followingId) {
        ApiResponse<Map<String, Object>> resp = followService.toggleFollow(followerId, followingId);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/following-ids")
    public ResponseEntity<ApiResponse<List<Long>>> getFollowingIds(@RequestParam("userId") Long userId) {
        return ResponseEntity.ok(followService.getFollowingIds(userId));
    }

    @GetMapping("/followers/{userId}")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getFollowers(@PathVariable Long userId) {
        return ResponseEntity.ok(followService.getFollowers(userId));
    }

    @GetMapping("/following/{userId}")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getFollowing(@PathVariable Long userId) {
        return ResponseEntity.ok(followService.getFollowingUsers(userId));
    }

    @GetMapping("/counts/{userId}")
    public ResponseEntity<ApiResponse<Map<String, Long>>> getCounts(@PathVariable Long userId) {
        return ResponseEntity.ok(followService.getCounts(userId));
    }
}
