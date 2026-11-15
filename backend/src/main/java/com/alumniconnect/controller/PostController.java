package com.alumniconnect.controller;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.CommentRequest;
import com.alumniconnect.dto.CommentResponse;
import com.alumniconnect.dto.PostRequest;
import com.alumniconnect.dto.PostResponse;
import com.alumniconnect.service.PostService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/posts")
public class PostController {

    private final PostService postService;

    public PostController(PostService postService) {
        this.postService = postService;
    }

    @PostMapping("/create")
    public ResponseEntity<ApiResponse<PostResponse>> createPost(
            @RequestParam("userId") Long userId,
            @RequestBody PostRequest request) {
        ApiResponse<PostResponse> resp = postService.createPost(userId, request);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/feed")
    public ResponseEntity<ApiResponse<List<PostResponse>>> getFeed(
            @RequestParam(value = "userId", required = false) Long userId) {
        ApiResponse<List<PostResponse>> resp = postService.getAllPosts(userId);
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/{postId}/like")
    public ResponseEntity<ApiResponse<PostResponse>> toggleLike(
            @PathVariable Long postId,
            @RequestParam("userId") Long userId) {
        ApiResponse<PostResponse> resp = postService.toggleLike(postId, userId);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/{postId}/comment")
    public ResponseEntity<ApiResponse<CommentResponse>> addComment(
            @PathVariable Long postId,
            @RequestParam("userId") Long userId,
            @RequestBody CommentRequest request) {
        ApiResponse<CommentResponse> resp = postService.addComment(postId, userId, request);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/{postId}/repost")
    public ResponseEntity<ApiResponse<PostResponse>> repost(
            @PathVariable Long postId,
            @RequestParam("userId") Long userId,
            @RequestBody(required = false) Map<String, String> body) {
        String thoughts = body != null ? body.get("thoughts") : null;
        ApiResponse<PostResponse> resp = postService.repost(postId, userId, thoughts);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/{postId}/share")
    public ResponseEntity<ApiResponse<Integer>> share(@PathVariable Long postId) {
        ApiResponse<Integer> resp = postService.sharePost(postId);
        return ResponseEntity.ok(resp);
    }
}
