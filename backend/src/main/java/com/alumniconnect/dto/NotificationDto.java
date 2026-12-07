package com.alumniconnect.dto;

import com.alumniconnect.model.Notification;
import java.time.LocalDateTime;

public class NotificationDto {
    private Long id;
    private Long receiverId;
    private UserResponse sender;
    private String type;
    private String category;
    private String message;
    private String previewText;
    private Long referenceId;
    private String targetUrl;
    private boolean isRead;
    private LocalDateTime createdAt;

    public NotificationDto() {}

    public static NotificationDto fromEntity(Notification n) {
        NotificationDto dto = new NotificationDto();
        dto.setId(n.getId());
        dto.setReceiverId(n.getReceiver() != null ? n.getReceiver().getId() : null);
        if (n.getSender() != null) {
            dto.setSender(UserResponse.fromUser(n.getSender()));
        }
        dto.setType(n.getType());
        dto.setCategory(n.getCategory());
        dto.setMessage(n.getMessage());
        dto.setPreviewText(n.getPreviewText());
        dto.setReferenceId(n.getReferenceId());
        dto.setTargetUrl(n.getTargetUrl());
        dto.setRead(Boolean.TRUE.equals(n.getIsRead()));
        dto.setCreatedAt(n.getCreatedAt());
        return dto;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getReceiverId() { return receiverId; }
    public void setReceiverId(Long receiverId) { this.receiverId = receiverId; }

    public UserResponse getSender() { return sender; }
    public void setSender(UserResponse sender) { this.sender = sender; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getPreviewText() { return previewText; }
    public void setPreviewText(String previewText) { this.previewText = previewText; }

    public Long getReferenceId() { return referenceId; }
    public void setReferenceId(Long referenceId) { this.referenceId = referenceId; }

    public String getTargetUrl() { return targetUrl; }
    public void setTargetUrl(String targetUrl) { this.targetUrl = targetUrl; }

    public boolean isRead() { return isRead; }
    public void setRead(boolean read) { isRead = read; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
