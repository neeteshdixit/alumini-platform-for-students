package com.alumniconnect.dto;

public class ConnectionRequestDto {
    private Long senderId;
    private Long receiverId;

    public ConnectionRequestDto() {}

    public Long getSenderId() { return senderId; }
    public void setSenderId(Long senderId) { this.senderId = senderId; }

    public Long getReceiverId() { return receiverId; }
    public void setReceiverId(Long receiverId) { this.receiverId = receiverId; }
}
