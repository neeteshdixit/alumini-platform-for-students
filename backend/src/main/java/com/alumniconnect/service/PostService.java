package com.alumniconnect.service;

import com.alumniconnect.dto.*;
import com.alumniconnect.model.*;
import com.alumniconnect.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class PostService {

    private final PostRepository postRepository;
    private final PostLikeRepository postLikeRepository;
    private final PostCommentRepository postCommentRepository;
    private final PostAttachmentRepository postAttachmentRepository;
    private final UserRepository userRepository;
    private final FollowRepository followRepository;
    private final NotificationService notificationService;
    private final RealtimeEventService realtimeEventService;

    public PostService(PostRepository postRepository,
                       PostLikeRepository postLikeRepository,
                       PostCommentRepository postCommentRepository,
                       PostAttachmentRepository postAttachmentRepository,
                       UserRepository userRepository,
                       FollowRepository followRepository,
                       NotificationService notificationService,
                       RealtimeEventService realtimeEventService) {
        this.postRepository = postRepository;
        this.postLikeRepository = postLikeRepository;
        this.postCommentRepository = postCommentRepository;
        this.postAttachmentRepository = postAttachmentRepository;
        this.userRepository = userRepository;
        this.followRepository = followRepository;
        this.notificationService = notificationService;
        this.realtimeEventService = realtimeEventService;
    }

    @Transactional
    public ApiResponse<PostResponse> createPost(Long userId, PostRequest request) {
        boolean hasAttachments = request.getAttachments() != null && !request.getAttachments().isEmpty();
        boolean hasMediaUrl = request.getMediaUrl() != null && !request.getMediaUrl().isBlank();
        boolean hasContent = request.getContent() != null && !request.getContent().trim().isBlank();

        if (!hasContent && !hasAttachments && !hasMediaUrl) {
            return ApiResponse.error("Post content or attachment cannot be empty.");
        }

        Optional<User> authorOpt = userRepository.findById(userId);
        if (authorOpt.isEmpty()) {
            return ApiResponse.error("Author user not found.");
        }

        User author = authorOpt.get();
        Post post = new Post();
        post.setAuthor(author);
        post.setContent(hasContent ? request.getContent().trim() : "Shared an attachment");
        post.setMediaUrl(hasMediaUrl ? request.getMediaUrl().trim() : null);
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

        attachFilesToPost(post, request);

        Post saved = postRepository.save(post);
        PostResponse dto = enrichPostResponse(saved, userId);

        // Notify all followers (in-app notification + HTML email respecting preferences)
        List<User> followers = followRepository.findByFollowingId(author.getId())
                .stream()
                .map(Follow::getFollower)
                .collect(Collectors.toList());
        for (User follower : followers) {
            notificationService.createAndDispatch(
                    follower,
                    author,
                    "NEW_POST",
                    "POSTS",
                    author.getFullName() + " published a new post.",
                    saved.getContent(),
                    saved.getId(),
                    "/posts/" + saved.getId(),
                    "📢 " + author.getFullName() + " shared a new post on AlumniConnect"
            );
        }

        realtimeEventService.broadcast("feed-update", Map.of(
                "action", "NEW_POST",
                "post", dto
        ));

        return ApiResponse.success("Post published successfully!", dto);
    }

    private void attachFilesToPost(Post post, PostRequest request) {
        List<PostAttachment> built = new ArrayList<>();
        if (request.getAttachments() != null && !request.getAttachments().isEmpty()) {
            for (PostAttachmentDto dto : request.getAttachments()) {
                if (dto.getFileUrl() == null || dto.getFileUrl().isBlank()) continue;
                PostAttachment att = new PostAttachment();
                att.setPost(post);
                att.setFileUrl(dto.getFileUrl().trim());
                att.setFileName(dto.getFileName() != null && !dto.getFileName().isBlank()
                        ? dto.getFileName().trim()
                        : extractFileName(dto.getFileUrl()));
                att.setFileType(dto.getFileType() != null ? dto.getFileType() : inferMimeType(att.getFileName()));
                att.setCategory(dto.getCategory() != null ? dto.getCategory() : inferCategory(att.getFileName(), att.getFileType()));
                att.setFileSize(dto.getFileSize());
                att.setCreatedAt(LocalDateTime.now());
                built.add(att);
            }
        } else if (request.getMediaUrl() != null && !request.getMediaUrl().isBlank()) {
            String url = request.getMediaUrl().trim();
            String fileName = extractFileName(url);
            PostAttachment att = new PostAttachment();
            att.setPost(post);
            att.setFileUrl(url);
            att.setFileName(fileName);
            att.setFileType(inferMimeType(fileName));
            att.setCategory(inferCategory(fileName, att.getFileType()));
            att.setCreatedAt(LocalDateTime.now());
            built.add(att);
        }

        post.getAttachments().clear();
        post.getAttachments().addAll(built);
        if (!built.isEmpty() && (post.getMediaUrl() == null || post.getMediaUrl().isBlank())) {
            post.setMediaUrl(built.get(0).getFileUrl());
        }
    }

    private String extractFileName(String url) {
        if (url == null) return "attachment";
        int qIdx = url.indexOf('?');
        String clean = qIdx >= 0 ? url.substring(0, qIdx) : url;
        int slash = clean.lastIndexOf('/');
        String raw = slash >= 0 ? clean.substring(slash + 1) : clean;
        // Strip UUID prefix like 1a2b3c4d_ if present
        if (raw.length() > 9 && raw.charAt(8) == '_') {
            return raw.substring(9);
        }
        return raw.isBlank() ? "attachment" : raw;
    }

    private String inferMimeType(String fileName) {
        String lower = fileName != null ? fileName.toLowerCase() : "";
        if (lower.endsWith(".pdf")) return "application/pdf";
        if (lower.endsWith(".doc")) return "application/msword";
        if (lower.endsWith(".docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        if (lower.endsWith(".txt")) return "text/plain";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".gif")) return "image/gif";
        if (lower.endsWith(".webp")) return "image/webp";
        return "image/jpeg";
    }

    private String inferCategory(String fileName, String mimeType) {
        String lower = fileName != null ? fileName.toLowerCase() : "";
        String mime = mimeType != null ? mimeType.toLowerCase() : "";
        if (lower.endsWith(".pdf") || mime.contains("pdf")) return "PDF";
        if (lower.endsWith(".doc") || lower.endsWith(".docx") || lower.endsWith(".txt")
                || lower.endsWith(".ppt") || lower.endsWith(".pptx")
                || lower.endsWith(".xls") || lower.endsWith(".xlsx")
                || lower.endsWith(".rtf")
                || mime.contains("word") || mime.contains("document") || mime.contains("text")) {
            return "DOCUMENT";
        }
        return "IMAGE";
    }

    public ApiResponse<List<PostResponse>> getAllPosts(Long currentUserId) {
        List<Post> posts = postRepository.findAllByOrderByCreatedAtDesc();
        List<PostResponse> responses = posts.stream()
                .map(post -> enrichPostResponse(post, currentUserId))
                .collect(Collectors.toList());
        return ApiResponse.success("Feed loaded successfully.", responses);
    }

    public ApiResponse<Map<String, Object>> getFeedPaged(Long currentUserId, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(30, Math.max(1, size)));
        Page<Post> postPage = postRepository.findAllByOrderByCreatedAtDesc(pageable);

        List<PostResponse> items = postPage.getContent().stream()
                .map(post -> enrichPostResponse(post, currentUserId))
                .collect(Collectors.toList());

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("posts", items);
        payload.put("currentPage", postPage.getNumber());
        payload.put("hasMore", postPage.hasNext());
        payload.put("totalElements", postPage.getTotalElements());
        return ApiResponse.success("Feed page loaded.", payload);
    }

    public ApiResponse<PostResponse> getPostById(Long postId, Long currentUserId) {
        Optional<Post> postOpt = postRepository.findById(postId);
        if (postOpt.isEmpty()) {
            return ApiResponse.error("Post not found.");
        }
        return ApiResponse.success("Post retrieved.", enrichPostResponse(postOpt.get(), currentUserId));
    }

    public ApiResponse<List<PostResponse>> getPostsByUser(Long authorId, Long viewerId) {
        List<Post> posts = postRepository.findByAuthorIdOrderByCreatedAtDesc(authorId);
        List<PostResponse> responses = posts.stream()
                .map(post -> enrichPostResponse(post, viewerId))
                .collect(Collectors.toList());
        return ApiResponse.success("User posts retrieved.", responses);
    }

    @Transactional
    public ApiResponse<PostResponse> editPost(Long postId, Long userId, PostRequest request) {
        Optional<Post> postOpt = postRepository.findById(postId);
        if (postOpt.isEmpty()) {
            return ApiResponse.error("Post not found.");
        }
        Post post = postOpt.get();
        if (!post.getAuthor().getId().equals(userId)) {
            return ApiResponse.error("Unauthorized: You can only edit your own posts.");
        }
        if (request.getContent() == null || request.getContent().trim().isBlank()) {
            return ApiResponse.error("Post content cannot be empty.");
        }

        post.setContent(request.getContent().trim());
        post.setUpdatedAt(LocalDateTime.now());
        if (request.getAttachments() != null || request.getMediaUrl() != null) {
            post.setMediaUrl(request.getMediaUrl());
            attachFilesToPost(post, request);
        }

        Post saved = postRepository.save(post);
        PostResponse dto = enrichPostResponse(saved, userId);

        realtimeEventService.broadcast("feed-update", Map.of(
                "action", "POST_UPDATED",
                "post", dto
        ));

        return ApiResponse.success("Post updated successfully!", dto);
    }

    @Transactional
    public ApiResponse<String> deletePost(Long postId, Long userId) {
        Optional<Post> postOpt = postRepository.findById(postId);
        if (postOpt.isEmpty()) {
            return ApiResponse.error("Post not found.");
        }
        Post post = postOpt.get();
        if (!post.getAuthor().getId().equals(userId)) {
            return ApiResponse.error("Unauthorized: You can only delete your own posts.");
        }

        postRepository.clearOriginalPostReferences(postId);
        postLikeRepository.deleteByPostId(postId);
        postCommentRepository.deleteByPostId(postId);
        postAttachmentRepository.deleteByPostId(postId);
        postRepository.delete(post);

        realtimeEventService.broadcast("feed-update", Map.of(
                "action", "POST_DELETED",
                "postId", postId
        ));

        return ApiResponse.success("Post deleted successfully.", null);
    }

    @Transactional
    public ApiResponse<PostResponse> toggleLike(Long postId, Long userId) {
        Optional<Post> postOpt = postRepository.findById(postId);
        Optional<User> userOpt = userRepository.findById(userId);

        if (postOpt.isEmpty() || userOpt.isEmpty()) {
            return ApiResponse.error("Post or user not found.");
        }

        Post post = postOpt.get();
        User actor = userOpt.get();

        boolean alreadyLiked = postLikeRepository.existsByPostIdAndUserId(postId, userId);
        boolean likedNow;

        if (alreadyLiked) {
            postLikeRepository.deleteByPostIdAndUserId(postId, userId);
            post.setLikesCount(Math.max(0, post.getLikesCount() - 1));
            likedNow = false;
        } else {
            PostLike newLike = new PostLike(post, actor);
            postLikeRepository.save(newLike);
            post.setLikesCount(post.getLikesCount() + 1);
            likedNow = true;

            notificationService.createAndDispatch(
                    post.getAuthor(),
                    actor,
                    "POST_LIKE",
                    "POSTS",
                    actor.getFullName() + " reacted to your post.",
                    post.getContent(),
                    post.getId(),
                    "/posts/" + post.getId(),
                    "❤️ " + actor.getFullName() + " liked your post on AlumniConnect"
            );
        }

        Post updatedPost = postRepository.save(post);
        PostResponse dto = enrichPostResponse(updatedPost, userId);

        realtimeEventService.broadcast("feed-update", Map.of(
                "action", "POST_LIKED",
                "postId", postId,
                "likesCount", updatedPost.getLikesCount(),
                "actorId", userId,
                "likedNow", likedNow
        ));

        return ApiResponse.success(likedNow ? "Post liked!" : "Post unliked.", dto);
    }

    @Transactional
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
        User actor = userOpt.get();

        PostComment comment = new PostComment(post, actor, request.getContent().trim());
        PostComment saved = postCommentRepository.save(comment);

        post.setCommentsCount(post.getCommentsCount() + 1);
        postRepository.save(post);

        CommentResponse commentDto = CommentResponse.fromEntity(saved);

        notificationService.createAndDispatch(
                post.getAuthor(),
                actor,
                "POST_COMMENT",
                "POSTS",
                actor.getFullName() + " commented on your post.",
                "\"" + comment.getContent() + "\"",
                post.getId(),
                "/posts/" + post.getId(),
                "💬 " + actor.getFullName() + " commented on your post"
        );

        realtimeEventService.broadcast("feed-update", Map.of(
                "action", "POST_COMMENTED",
                "postId", postId,
                "commentsCount", post.getCommentsCount(),
                "comment", commentDto
        ));

        return ApiResponse.success("Comment added!", commentDto);
    }

    @Transactional
    public ApiResponse<PostResponse> repost(Long postId, Long userId, String thoughts) {
        Optional<Post> origOpt = postRepository.findById(postId);
        Optional<User> userOpt = userRepository.findById(userId);

        if (origOpt.isEmpty() || userOpt.isEmpty()) {
            return ApiResponse.error("Original post or user not found.");
        }

        Post original = origOpt.get();
        User actor = userOpt.get();

        Post repost = new Post();
        repost.setAuthor(actor);
        repost.setContent(thoughts != null && !thoughts.isBlank() ? thoughts.trim() : "Reposted");
        repost.setOriginalPost(original);
        repost.setCreatedAt(LocalDateTime.now());

        Post savedRepost = postRepository.save(repost);

        original.setRepostCount(original.getRepostCount() + 1);
        postRepository.save(original);

        notificationService.createAndDispatch(
                original.getAuthor(),
                actor,
                "POST_REPOST",
                "POSTS",
                actor.getFullName() + " reposted your post.",
                original.getContent(),
                original.getId(),
                "/posts/" + original.getId(),
                "🔄 " + actor.getFullName() + " shared your post on AlumniConnect"
        );

        PostResponse dto = enrichPostResponse(savedRepost, userId);
        realtimeEventService.broadcast("feed-update", Map.of(
                "action", "NEW_POST",
                "post", dto
        ));

        return ApiResponse.success("Reposted successfully!", dto);
    }

    @Transactional
    public ApiResponse<Integer> sharePost(Long postId, Long actorUserId) {
        Optional<Post> postOpt = postRepository.findById(postId);
        if (postOpt.isEmpty()) {
            return ApiResponse.error("Post not found.");
        }
        Post post = postOpt.get();
        post.setSharesCount(post.getSharesCount() + 1);
        postRepository.save(post);

        if (actorUserId != null) {
            userRepository.findById(actorUserId).ifPresent(actor ->
                    notificationService.createAndDispatch(
                            post.getAuthor(),
                            actor,
                            "POST_SHARE",
                            "POSTS",
                            actor.getFullName() + " shared your post.",
                            post.getContent(),
                            post.getId(),
                            "/posts/" + post.getId(),
                            "🔗 " + actor.getFullName() + " shared your post"
                    )
            );
        }

        realtimeEventService.broadcast("feed-update", Map.of(
                "action", "POST_SHARED",
                "postId", postId,
                "sharesCount", post.getSharesCount()
        ));

        return ApiResponse.success("Post shared!", post.getSharesCount());
    }

    private PostResponse enrichPostResponse(Post post, Long currentUserId) {
        boolean isLiked = currentUserId != null && postLikeRepository.existsByPostIdAndUserId(post.getId(), currentUserId);
        PostResponse resp = PostResponse.fromEntity(post, isLiked);
        List<PostComment> comments = postCommentRepository.findByPostIdOrderByCreatedAtAsc(post.getId());
        resp.setComments(comments.stream().map(CommentResponse::fromEntity).collect(Collectors.toList()));
        return resp;
    }
}
