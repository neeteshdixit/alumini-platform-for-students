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
        if (!resp.isSuccess()) return ResponseEntity.badRequest().body(resp);
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/feed")
    public ResponseEntity<ApiResponse<List<PostResponse>>> getFeed(
            @RequestParam(value = "userId", required = false) Long userId) {
        return ResponseEntity.ok(postService.getAllPosts(userId));
    }

    @GetMapping("/feed/paged")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getFeedPaged(
            @RequestParam(value = "userId", required = false) Long userId,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "10") int size) {
        return ResponseEntity.ok(postService.getFeedPaged(userId, page, size));
    }

    @GetMapping("/{postId}")
    public ResponseEntity<ApiResponse<PostResponse>> getPostById(
            @PathVariable Long postId,
            @RequestParam(value = "userId", required = false) Long userId) {
        ApiResponse<PostResponse> resp = postService.getPostById(postId, userId);
        if (!resp.isSuccess()) return ResponseEntity.badRequest().body(resp);
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/user/{authorId}")
    public ResponseEntity<ApiResponse<List<PostResponse>>> getPostsByUser(
            @PathVariable Long authorId,
            @RequestParam(value = "viewerId", required = false) Long viewerId) {
        return ResponseEntity.ok(postService.getPostsByUser(authorId, viewerId));
    }

    @PutMapping("/{postId}")
    public ResponseEntity<ApiResponse<PostResponse>> editPost(
            @PathVariable Long postId,
            @RequestParam("userId") Long userId,
            @RequestBody PostRequest request) {
        ApiResponse<PostResponse> resp = postService.editPost(postId, userId, request);
        if (!resp.isSuccess()) return ResponseEntity.badRequest().body(resp);
        return ResponseEntity.ok(resp);
    }

    @DeleteMapping("/{postId}")
    public ResponseEntity<ApiResponse<String>> deletePost(
            @PathVariable Long postId,
            @RequestParam("userId") Long userId) {
        ApiResponse<String> resp = postService.deletePost(postId, userId);
        if (!resp.isSuccess()) return ResponseEntity.badRequest().body(resp);
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/{postId}/like")
    public ResponseEntity<ApiResponse<PostResponse>> toggleLike(
            @PathVariable Long postId,
            @RequestParam("userId") Long userId) {
        ApiResponse<PostResponse> resp = postService.toggleLike(postId, userId);
        if (!resp.isSuccess()) return ResponseEntity.badRequest().body(resp);
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/{postId}/comment")
    public ResponseEntity<ApiResponse<CommentResponse>> addComment(
            @PathVariable Long postId,
            @RequestParam("userId") Long userId,
            @RequestBody CommentRequest request) {
        ApiResponse<CommentResponse> resp = postService.addComment(postId, userId, request);
        if (!resp.isSuccess()) return ResponseEntity.badRequest().body(resp);
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/{postId}/repost")
    public ResponseEntity<ApiResponse<PostResponse>> repost(
            @PathVariable Long postId,
            @RequestParam("userId") Long userId,
            @RequestBody(required = false) Map<String, String> body) {
        String thoughts = body != null ? body.get("thoughts") : null;
        ApiResponse<PostResponse> resp = postService.repost(postId, userId, thoughts);
        if (!resp.isSuccess()) return ResponseEntity.badRequest().body(resp);
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/{postId}/share")
    public ResponseEntity<ApiResponse<Integer>> share(
            @PathVariable Long postId,
            @RequestParam(value = "userId", required = false) Long userId) {
        ApiResponse<Integer> resp = postService.sharePost(postId, userId);
        if (!resp.isSuccess()) return ResponseEntity.badRequest().body(resp);
        return ResponseEntity.ok(resp);
    }
}
