package com.alumniconnect.dto;

import com.alumniconnect.model.Message;
import java.time.LocalDateTime;

public class MessageDto {
    private Long id;
    private Long senderId;
    private Long receiverId;
    private String senderName;
    private String senderProfilePicture;
    private String content;
    private LocalDateTime createdAt;

    public MessageDto() {}

    public static MessageDto fromEntity(Message msg) {
        MessageDto dto = new MessageDto();
        dto.setId(msg.getId());
        if (msg.getSender() != null) {
            dto.setSenderId(msg.getSender().getId());
            dto.setSenderName(msg.getSender().getFullName());
            dto.setSenderProfilePicture(msg.getSender().getProfilePicture());
        }
        if (msg.getReceiver() != null) {
            dto.setReceiverId(msg.getReceiver().getId());
        }
        dto.setContent(msg.getContent());
        dto.setCreatedAt(msg.getCreatedAt());
        return dto;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getSenderId() { return senderId; }
    public void setSenderId(Long senderId) { this.senderId = senderId; }

    public Long getReceiverId() { return receiverId; }
    public void setReceiverId(Long receiverId) { this.receiverId = receiverId; }

    public String getSenderName() { return senderName; }
    public void setSenderName(String senderName) { this.senderName = senderName; }

    public String getSenderProfilePicture() { return senderProfilePicture; }
    public void setSenderProfilePicture(String senderProfilePicture) { this.senderProfilePicture = senderProfilePicture; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
