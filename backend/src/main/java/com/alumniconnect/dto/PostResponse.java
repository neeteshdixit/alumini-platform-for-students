package com.alumniconnect.dto;

import com.alumniconnect.model.Post;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class PostResponse {
    private Long id;
    private UserResponse author;
    private String content;
    private String mediaUrl;
    private int likesCount;
    private int commentsCount;
    private int sharesCount;
    private int repostCount;
    private boolean likedByCurrentUser;
    private PostResponse originalPost;
    private List<PostAttachmentDto> attachments = new ArrayList<>();
    private List<CommentResponse> comments = new ArrayList<>();
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public PostResponse() {}

    public static PostResponse fromEntity(Post post, boolean likedByCurrentUser) {
        PostResponse resp = new PostResponse();
        resp.setId(post.getId());
        if (post.getAuthor() != null) {
            resp.setAuthor(UserResponse.fromUser(post.getAuthor()));
        }
        resp.setContent(post.getContent());
        resp.setMediaUrl(post.getMediaUrl());
        resp.setLikesCount(post.getLikesCount());
        resp.setCommentsCount(post.getCommentsCount());
        resp.setSharesCount(post.getSharesCount());
        resp.setRepostCount(post.getRepostCount());
        resp.setLikedByCurrentUser(likedByCurrentUser);
        resp.setCreatedAt(post.getCreatedAt());
        resp.setUpdatedAt(post.getUpdatedAt());

        if (post.getAttachments() != null && !post.getAttachments().isEmpty()) {
            for (com.alumniconnect.model.PostAttachment att : post.getAttachments()) {
                resp.getAttachments().add(PostAttachmentDto.fromEntity(att));
            }
            if (resp.getMediaUrl() == null || resp.getMediaUrl().isBlank()) {
                resp.setMediaUrl(post.getAttachments().get(0).getFileUrl());
            }
        } else if (post.getMediaUrl() != null && !post.getMediaUrl().isBlank()) {
            PostAttachmentDto fallback = new PostAttachmentDto();
            fallback.setFileUrl(post.getMediaUrl());
            String urlLower = post.getMediaUrl().toLowerCase();
            String fileName = post.getMediaUrl().contains("/")
                    ? post.getMediaUrl().substring(post.getMediaUrl().lastIndexOf('/') + 1)
                    : post.getMediaUrl();
            fallback.setFileName(fileName);
            if (urlLower.endsWith(".pdf")) {
                fallback.setCategory("PDF");
                fallback.setFileType("application/pdf");
            } else if (urlLower.endsWith(".doc") || urlLower.endsWith(".docx") || urlLower.endsWith(".txt")
                    || urlLower.endsWith(".ppt") || urlLower.endsWith(".pptx")
                    || urlLower.endsWith(".xls") || urlLower.endsWith(".xlsx")) {
                fallback.setCategory("DOCUMENT");
                fallback.setFileType("application/octet-stream");
            } else {
                fallback.setCategory("IMAGE");
                fallback.setFileType("image/*");
            }
            resp.getAttachments().add(fallback);
        }

        if (post.getOriginalPost() != null) {
            resp.setOriginalPost(PostResponse.fromEntity(post.getOriginalPost(), false));
        }

        return resp;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public UserResponse getAuthor() { return author; }
    public void setAuthor(UserResponse author) { this.author = author; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getMediaUrl() { return mediaUrl; }
    public void setMediaUrl(String mediaUrl) { this.mediaUrl = mediaUrl; }

    public int getLikesCount() { return likesCount; }
    public void setLikesCount(int likesCount) { this.likesCount = likesCount; }

    public int getCommentsCount() { return commentsCount; }
    public void setCommentsCount(int commentsCount) { this.commentsCount = commentsCount; }

    public int getSharesCount() { return sharesCount; }
    public void setSharesCount(int sharesCount) { this.sharesCount = sharesCount; }

    public int getRepostCount() { return repostCount; }
    public void setRepostCount(int repostCount) { this.repostCount = repostCount; }

    public boolean isLikedByCurrentUser() { return likedByCurrentUser; }
    public void setLikedByCurrentUser(boolean likedByCurrentUser) { this.likedByCurrentUser = likedByCurrentUser; }

    public PostResponse getOriginalPost() { return originalPost; }
    public void setOriginalPost(PostResponse originalPost) { this.originalPost = originalPost; }

    public List<PostAttachmentDto> getAttachments() { return attachments; }
    public void setAttachments(List<PostAttachmentDto> attachments) { this.attachments = attachments; }

    public List<CommentResponse> getComments() { return comments; }
    public void setComments(List<CommentResponse> comments) { this.comments = comments; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
