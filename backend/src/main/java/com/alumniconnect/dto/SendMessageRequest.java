package com.alumniconnect.dto;

public class SendMessageRequest {
    private Long senderId;
    private Long receiverId;
    private String content;

    public SendMessageRequest() {}

    public Long getSenderId() { return senderId; }
    public void setSenderId(Long senderId) { this.senderId = senderId; }

    public Long getReceiverId() { return receiverId; }
    public void setReceiverId(Long receiverId) { this.receiverId = receiverId; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
}
