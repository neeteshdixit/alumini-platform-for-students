package com.alumniconnect.dto;

import com.alumniconnect.model.Connection;

import java.time.LocalDateTime;

public class ConnectionResponse {
    private Long id;
    private UserResponse sender;
    private UserResponse receiver;
    private String status;
    private LocalDateTime createdAt;

    public ConnectionResponse() {}

    public static ConnectionResponse fromEntity(Connection conn) {
        ConnectionResponse resp = new ConnectionResponse();
        resp.setId(conn.getId());
        if (conn.getSender() != null) {
            resp.setSender(UserResponse.fromUser(conn.getSender()));
        }
        if (conn.getReceiver() != null) {
            resp.setReceiver(UserResponse.fromUser(conn.getReceiver()));
        }
        resp.setStatus(conn.getStatus());
        resp.setCreatedAt(conn.getCreatedAt());
        return resp;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public UserResponse getSender() { return sender; }
    public void setSender(UserResponse sender) { this.sender = sender; }

    public UserResponse getReceiver() { return receiver; }
    public void setReceiver(UserResponse receiver) { this.receiver = receiver; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
