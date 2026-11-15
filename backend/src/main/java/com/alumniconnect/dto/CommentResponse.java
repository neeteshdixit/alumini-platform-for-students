package com.alumniconnect.dto;

import com.alumniconnect.model.PostComment;
import java.time.LocalDateTime;

public class CommentResponse {
    private Long id;
    private Long postId;
    private UserResponse author;
    private String content;
    private LocalDateTime createdAt;

    public CommentResponse() {}

    public static CommentResponse fromEntity(PostComment comment) {
        CommentResponse resp = new CommentResponse();
        resp.setId(comment.getId());
        if (comment.getPost() != null) {
            resp.setPostId(comment.getPost().getId());
        }
        if (comment.getUser() != null) {
            resp.setAuthor(UserResponse.fromUser(comment.getUser()));
        }
        resp.setContent(comment.getContent());
        resp.setCreatedAt(comment.getCreatedAt());
        return resp;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getPostId() { return postId; }
    public void setPostId(Long postId) { this.postId = postId; }

    public UserResponse getAuthor() { return author; }
    public void setAuthor(UserResponse author) { this.author = author; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
