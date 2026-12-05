package com.alumniconnect.dto;

import java.util.ArrayList;
import java.util.List;

public class ChatSessionResponse {
    private UserResponse peer;
    private List<MessageDto> messages = new ArrayList<>();
    private String connectionStatus; // CONNECTED, NONE, PENDING_SENT, PENDING_RECEIVED, REJECTED
    private Long pendingRequestId;
    private boolean locked;
    private long remainingSeconds; // 0..60 for intro window, -1 if connected/unlimited
    private boolean trialStarted;
    private String lockMessage;

    public ChatSessionResponse() {}

    public UserResponse getPeer() { return peer; }
    public void setPeer(UserResponse peer) { this.peer = peer; }

    public List<MessageDto> getMessages() { return messages; }
    public void setMessages(List<MessageDto> messages) { this.messages = messages; }

    public String getConnectionStatus() { return connectionStatus; }
    public void setConnectionStatus(String connectionStatus) { this.connectionStatus = connectionStatus; }

    public Long getPendingRequestId() { return pendingRequestId; }
    public void setPendingRequestId(Long pendingRequestId) { this.pendingRequestId = pendingRequestId; }

    public boolean isLocked() { return locked; }
    public void setLocked(boolean locked) { this.locked = locked; }

    public long getRemainingSeconds() { return remainingSeconds; }
    public void setRemainingSeconds(long remainingSeconds) { this.remainingSeconds = remainingSeconds; }

    public boolean isTrialStarted() { return trialStarted; }
    public void setTrialStarted(boolean trialStarted) { this.trialStarted = trialStarted; }

    public String getLockMessage() { return lockMessage; }
    public void setLockMessage(String lockMessage) { this.lockMessage = lockMessage; }
}
