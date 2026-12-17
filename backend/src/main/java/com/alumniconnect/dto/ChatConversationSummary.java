package com.alumniconnect.dto;

import java.time.LocalDateTime;

public class ChatConversationSummary {
    private UserResponse peer;
    private String lastMessage;
    private LocalDateTime lastMessageAt;
    private String connectionStatus;
    private boolean locked;
    private long remainingSeconds;
    private long unreadCount;

    public ChatConversationSummary() {}

    public UserResponse getPeer() { return peer; }
    public void setPeer(UserResponse peer) { this.peer = peer; }

    public String getLastMessage() { return lastMessage; }
    public void setLastMessage(String lastMessage) { this.lastMessage = lastMessage; }

    public LocalDateTime getLastMessageAt() { return lastMessageAt; }
    public void setLastMessageAt(LocalDateTime lastMessageAt) { this.lastMessageAt = lastMessageAt; }

    public String getConnectionStatus() { return connectionStatus; }
    public void setConnectionStatus(String connectionStatus) { this.connectionStatus = connectionStatus; }

    public boolean isLocked() { return locked; }
    public void setLocked(boolean locked) { this.locked = locked; }

    public long getRemainingSeconds() { return remainingSeconds; }
    public void setRemainingSeconds(long remainingSeconds) { this.remainingSeconds = remainingSeconds; }

    public long getUnreadCount() { return unreadCount; }
    public void setUnreadCount(long unreadCount) { this.unreadCount = unreadCount; }
}
