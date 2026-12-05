package com.alumniconnect.service;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.CommentRequest;
import com.alumniconnect.dto.CommentResponse;
import com.alumniconnect.dto.PostRequest;
import com.alumniconnect.dto.PostResponse;
import com.alumniconnect.model.Follow;
import com.alumniconnect.model.Post;
import com.alumniconnect.model.PostComment;
import com.alumniconnect.model.PostLike;
import com.alumniconnect.model.User;
import com.alumniconnect.repository.FollowRepository;
import com.alumniconnect.repository.PostCommentRepository;
import com.alumniconnect.repository.PostLikeRepository;
import com.alumniconnect.repository.PostRepository;
import com.alumniconnect.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class PostService {

    private final PostRepository postRepository;
    private final PostLikeRepository postLikeRepository;
    private final PostCommentRepository postCommentRepository;
    private final UserRepository userRepository;
    private final FollowRepository followRepository;
    private final EmailService emailService;

    public PostService(PostRepository postRepository,
                       PostLikeRepository postLikeRepository,
                       PostCommentRepository postCommentRepository,
                       UserRepository userRepository,
                       FollowRepository followRepository,
                       EmailService emailService) {
        this.postRepository = postRepository;
        this.postLikeRepository = postLikeRepository;
        this.postCommentRepository = postCommentRepository;
        this.userRepository = userRepository;
        this.followRepository = followRepository;
        this.emailService = emailService;
    }

    public ApiResponse<PostResponse> createPost(Long userId, PostRequest request) {
        if (request.getContent() == null || request.getContent().trim().isBlank()) {
            return ApiResponse.error("Post content cannot be empty.");
        }

        Optional<User> authorOpt = userRepository.findById(userId);
        if (authorOpt.isEmpty()) {
            return ApiResponse.error("Author user not found.");
        }

        Post post = new Post();
        post.setAuthor(authorOpt.get());
        post.setContent(request.getContent().trim());
        post.setMediaUrl(request.getMediaUrl());
        post.setCreatedAt(LocalDateTime.now());

        if (request.getOriginalPostId() != null) {
            Optional<Post> origOpt = postRepository.findById(request.getOriginalPostId());
            if (origOpt.isPresent()) {
                Post orig = origOpt.get();
                post.setOriginalPost(orig);
                orig.setRepostCount(orig.getRepostCount() + 1);
                postRepository.save(orig);
            }
        }

        Post saved = postRepository.save(post);

        // Notify all followers via email asynchronously
        User author = authorOpt.get();
        List<User> followers = followRepository.findByFollowingId(author.getId())
                .stream()
                .map(Follow::getFollower)
                .collect(Collectors.toList());
        emailService.notifyFollowersAboutNewPost(author, saved, followers);

        return ApiResponse.success("Post published successfully!", PostResponse.fromEntity(saved, false));
    }

    public ApiResponse<List<PostResponse>> getAllPosts(Long currentUserId) {
        List<Post> posts = postRepository.findAllByOrderByCreatedAtDesc();
        List<PostResponse> responses = new ArrayList<>();

        for (Post post : posts) {
            boolean isLiked = false;
            if (currentUserId != null) {
                isLiked = postLikeRepository.existsByPostIdAndUserId(post.getId(), currentUserId);
            }
            PostResponse resp = PostResponse.fromEntity(post, isLiked);

            // Fetch comments for this post
            List<PostComment> comments = postCommentRepository.findByPostIdOrderByCreatedAtAsc(post.getId());
            List<CommentResponse> commentDtos = comments.stream()
                    .map(CommentResponse::fromEntity)
                    .collect(Collectors.toList());
            resp.setComments(commentDtos);

            responses.add(resp);
        }

        return ApiResponse.success("Feed loaded successfully.", responses);
    }

    @Transactional
    public ApiResponse<PostResponse> toggleLike(Long postId, Long userId) {
        Optional<Post> postOpt = postRepository.findById(postId);
        Optional<User> userOpt = userRepository.findById(userId);

        if (postOpt.isEmpty() || userOpt.isEmpty()) {
            return ApiResponse.error("Post or user not found.");
        }

        Post post = postOpt.get();
        User user = userOpt.get();

        boolean alreadyLiked = postLikeRepository.existsByPostIdAndUserId(postId, userId);
        boolean likedNow;

        if (alreadyLiked) {
            postLikeRepository.deleteByPostIdAndUserId(postId, userId);
            post.setLikesCount(Math.max(0, post.getLikesCount() - 1));
            likedNow = false;
        } else {
            PostLike newLike = new PostLike(post, user);
            postLikeRepository.save(newLike);
            post.setLikesCount(post.getLikesCount() + 1);
            likedNow = true;
        }

        Post updatedPost = postRepository.save(post);
        return ApiResponse.success(likedNow ? "Post liked!" : "Post unliked.", PostResponse.fromEntity(updatedPost, likedNow));
    }

    public ApiResponse<CommentResponse> addComment(Long postId, Long userId, CommentRequest request) {
        if (request.getContent() == null || request.getContent().trim().isBlank()) {
            return ApiResponse.error("Comment cannot be empty.");
        }

        Optional<Post> postOpt = postRepository.findById(postId);
        Optional<User> userOpt = userRepository.findById(userId);

        if (postOpt.isEmpty() || userOpt.isEmpty()) {
            return ApiResponse.error("Post or user not found.");
        }

        Post post = postOpt.get();
        User user = userOpt.get();

        PostComment comment = new PostComment(post, user, request.getContent().trim());
        PostComment saved = postCommentRepository.save(comment);

        post.setCommentsCount(post.getCommentsCount() + 1);
        postRepository.save(post);

        return ApiResponse.success("Comment added!", CommentResponse.fromEntity(saved));
    }

    public ApiResponse<PostResponse> repost(Long postId, Long userId, String thoughts) {
        Optional<Post> origOpt = postRepository.findById(postId);
        Optional<User> userOpt = userRepository.findById(userId);

        if (origOpt.isEmpty() || userOpt.isEmpty()) {
            return ApiResponse.error("Original post or user not found.");
        }

        Post original = origOpt.get();
        User user = userOpt.get();

        Post repost = new Post();
        repost.setAuthor(user);
        repost.setContent(thoughts != null && !thoughts.isBlank() ? thoughts.trim() : "Reposted");
        repost.setOriginalPost(original);
        repost.setCreatedAt(LocalDateTime.now());

        Post savedRepost = postRepository.save(repost);

        original.setRepostCount(original.getRepostCount() + 1);
        postRepository.save(original);

        return ApiResponse.success("Reposted successfully!", PostResponse.fromEntity(savedRepost, false));
    }

    public ApiResponse<Integer> sharePost(Long postId) {
        Optional<Post> postOpt = postRepository.findById(postId);
        if (postOpt.isEmpty()) {
            return ApiResponse.error("Post not found.");
        }
        Post post = postOpt.get();
        post.setSharesCount(post.getSharesCount() + 1);
        postRepository.save(post);
        return ApiResponse.success("Post shared!", post.getSharesCount());
    }
}
