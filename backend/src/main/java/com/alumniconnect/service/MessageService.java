package com.alumniconnect.service;

import com.alumniconnect.dto.*;
import com.alumniconnect.model.Connection;
import com.alumniconnect.model.Message;
import com.alumniconnect.model.User;
import com.alumniconnect.repository.ConnectionRepository;
import com.alumniconnect.repository.MessageRepository;
import com.alumniconnect.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class MessageService {

    public static final long INTRO_WINDOW_SECONDS = 60L;

    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final ConnectionRepository connectionRepository;
    private final RealtimeEventService realtimeEventService;

    public MessageService(MessageRepository messageRepository,
                          UserRepository userRepository,
                          ConnectionRepository connectionRepository,
                          RealtimeEventService realtimeEventService) {
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
        this.connectionRepository = connectionRepository;
        this.realtimeEventService = realtimeEventService;
    }

    @Transactional
    public ApiResponse<ChatSessionResponse> getChatSession(Long currentUserId, Long peerId) {
        if (currentUserId == null || peerId == null) {
            return ApiResponse.error("Both user IDs are required.");
        }
        if (currentUserId.equals(peerId)) {
            return ApiResponse.error("You cannot chat with yourself.");
        }

        Optional<User> currentOpt = userRepository.findById(currentUserId);
        Optional<User> peerOpt = userRepository.findById(peerId);
        if (currentOpt.isEmpty() || peerOpt.isEmpty()) {
            return ApiResponse.error("User not found.");
        }

        // Mark unread messages from peer as read
        int marked = messageRepository.markConversationRead(currentUserId, peerId);
        if (marked > 0) {
            long unreadTotal = messageRepository.countUnreadMessages(currentUserId);
            realtimeEventService.sendToUser(currentUserId, "message-update", Map.of("unreadCount", unreadTotal));
        }

        ChatSessionResponse session = buildSession(currentUserId, peerOpt.get());
        return ApiResponse.success("Chat loaded.", session);
    }

    @Transactional
    public ApiResponse<ChatSessionResponse> sendMessage(SendMessageRequest request) {
        if (request.getSenderId() == null || request.getReceiverId() == null) {
            return ApiResponse.error("Sender and receiver IDs are required.");
        }
        if (request.getSenderId().equals(request.getReceiverId())) {
            return ApiResponse.error("You cannot message yourself.");
        }
        if (request.getContent() == null || request.getContent().trim().isBlank()) {
            return ApiResponse.error("Message cannot be empty.");
        }

        Optional<User> senderOpt = userRepository.findById(request.getSenderId());
        Optional<User> receiverOpt = userRepository.findById(request.getReceiverId());
        if (senderOpt.isEmpty() || receiverOpt.isEmpty()) {
            return ApiResponse.error("Sender or receiver not found.");
        }

        User sender = senderOpt.get();
        User receiver = receiverOpt.get();

        ChatSessionResponse currentState = buildSession(sender.getId(), receiver);
        if (currentState.isLocked()) {
            return ApiResponse.error(currentState.getLockMessage());
        }

        Message msg = new Message(sender, receiver, request.getContent().trim());
        msg.setIsRead(false);
        messageRepository.save(msg);

        long receiverUnread = messageRepository.countUnreadMessages(receiver.getId());
        realtimeEventService.sendToUser(receiver.getId(), "message-update", Map.of(
                "senderId", sender.getId(),
                "unreadCount", receiverUnread
        ));

        ChatSessionResponse updated = buildSession(sender.getId(), receiver);
        return ApiResponse.success("Message sent.", updated);
    }

    public ApiResponse<Long> getUnreadCount(Long userId) {
        if (userId == null) return ApiResponse.error("User ID is required.");
        return ApiResponse.success("Unread message count fetched.", messageRepository.countUnreadMessages(userId));
    }

    public ApiResponse<List<ChatConversationSummary>> getConversations(Long currentUserId) {
        Optional<User> currentOpt = userRepository.findById(currentUserId);
        if (currentOpt.isEmpty()) {
            return ApiResponse.error("User not found.");
        }

        List<Message> allMessages = messageRepository.findAllByUserIdOrderByCreatedAtDesc(currentUserId);
        Map<Long, Message> latestMessageByPeer = new LinkedHashMap<>();

        for (Message m : allMessages) {
            Long peerId = m.getSender().getId().equals(currentUserId) ? m.getReceiver().getId() : m.getSender().getId();
            latestMessageByPeer.putIfAbsent(peerId, m);
        }

        List<User> allOtherUsers = userRepository.findAllByIdNot(currentUserId);
        Map<Long, User> userMap = new LinkedHashMap<>();
        for (Long peerId : latestMessageByPeer.keySet()) {
            Message latest = latestMessageByPeer.get(peerId);
            User peer = latest.getSender().getId().equals(currentUserId) ? latest.getReceiver() : latest.getSender();
            userMap.put(peerId, peer);
        }
        for (User u : allOtherUsers) {
            userMap.putIfAbsent(u.getId(), u);
        }

        List<ChatConversationSummary> summaries = new ArrayList<>();
        for (User peer : userMap.values()) {
            ChatSessionResponse state = buildSession(currentUserId, peer);
            ChatConversationSummary summary = new ChatConversationSummary();
            summary.setPeer(UserResponse.fromUser(peer));
            summary.setConnectionStatus(state.getConnectionStatus());
            summary.setLocked(state.isLocked());
            summary.setRemainingSeconds(state.getRemainingSeconds());
            summary.setUnreadCount(messageRepository.countUnreadFromSender(currentUserId, peer.getId()));

            Message latest = latestMessageByPeer.get(peer.getId());
            if (latest != null) {
                summary.setLastMessage(latest.getContent());
                summary.setLastMessageAt(latest.getCreatedAt());
            }
            summaries.add(summary);
        }

        return ApiResponse.success("Conversations retrieved.", summaries);
    }

    private ChatSessionResponse buildSession(Long currentUserId, User peer) {
        ChatSessionResponse session = new ChatSessionResponse();
        session.setPeer(UserResponse.fromUser(peer));

        List<Message> messages = messageRepository.findConversation(currentUserId, peer.getId());
        session.setMessages(messages.stream().map(MessageDto::fromEntity).collect(Collectors.toList()));

        Optional<Connection> connOpt = connectionRepository.findConnectionBetween(currentUserId, peer.getId());
        String status = "NONE";
        Long pendingReqId = null;

        if (connOpt.isPresent()) {
            Connection conn = connOpt.get();
            if ("ACCEPTED".equalsIgnoreCase(conn.getStatus())) {
                status = "CONNECTED";
            } else if ("PENDING".equalsIgnoreCase(conn.getStatus())) {
                if (conn.getSender().getId().equals(currentUserId)) {
                    status = "PENDING_SENT";
                } else {
                    status = "PENDING_RECEIVED";
                    pendingReqId = conn.getId();
                }
            } else {
                status = conn.getStatus();
            }
        }

        session.setConnectionStatus(status);
        session.setPendingRequestId(pendingReqId);

        if ("CONNECTED".equals(status)) {
            session.setLocked(false);
            session.setRemainingSeconds(-1);
            session.setTrialStarted(!messages.isEmpty());
            session.setLockMessage(null);
            return session;
        }

        if (messages.isEmpty()) {
            session.setLocked(false);
            session.setTrialStarted(false);
            session.setRemainingSeconds(INTRO_WINDOW_SECONDS);
            session.setLockMessage(null);
            return session;
        }

        session.setTrialStarted(true);
        LocalDateTime firstMessageTime = messages.get(0).getCreatedAt();
        long elapsedSeconds = Math.max(0L, Duration.between(firstMessageTime, LocalDateTime.now()).getSeconds());
        long remainingSeconds = Math.max(0L, INTRO_WINDOW_SECONDS - elapsedSeconds);

        session.setRemainingSeconds(remainingSeconds);

        if (remainingSeconds <= 0) {
            session.setLocked(true);
            if ("PENDING_SENT".equals(status)) {
                session.setLockMessage("1-minute intro chat expired! Your connection request is pending — chat unlocks once accepted.");
            } else if ("PENDING_RECEIVED".equals(status)) {
                session.setLockMessage("1-minute intro chat expired! Accept their connection request to continue chatting.");
            } else {
                session.setLockMessage("1-minute intro chat expired! Send a connection request to continue chatting.");
            }
        } else {
            session.setLocked(false);
            session.setLockMessage(null);
        }

        return session;
    }
}
