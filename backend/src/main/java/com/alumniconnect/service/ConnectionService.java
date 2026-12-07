package com.alumniconnect.service;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.ConnectionResponse;
import com.alumniconnect.dto.UserResponse;
import com.alumniconnect.model.Connection;
import com.alumniconnect.model.User;
import com.alumniconnect.repository.ConnectionRepository;
import com.alumniconnect.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ConnectionService {

    private final ConnectionRepository connectionRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final RealtimeEventService realtimeEventService;

    public ConnectionService(ConnectionRepository connectionRepository,
                             UserRepository userRepository,
                             NotificationService notificationService,
                             RealtimeEventService realtimeEventService) {
        this.connectionRepository = connectionRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.realtimeEventService = realtimeEventService;
    }

    public ApiResponse<ConnectionResponse> sendRequest(Long senderId, Long receiverId) {
        if (senderId == null || receiverId == null) {
            return ApiResponse.error("Sender and receiver IDs are required.");
        }
        if (senderId.equals(receiverId)) {
            return ApiResponse.error("You cannot send a connection request to yourself.");
        }

        Optional<User> senderOpt = userRepository.findById(senderId);
        Optional<User> receiverOpt = userRepository.findById(receiverId);

        if (senderOpt.isEmpty() || receiverOpt.isEmpty()) {
            return ApiResponse.error("Sender or receiver not found.");
        }

        User sender = senderOpt.get();
        User receiver = receiverOpt.get();

        Optional<Connection> existingOpt = connectionRepository.findConnectionBetween(senderId, receiverId);
        if (existingOpt.isPresent()) {
            Connection existing = existingOpt.get();
            if ("ACCEPTED".equalsIgnoreCase(existing.getStatus())) {
                return ApiResponse.error("You are already connected with this user.");
            }
            if ("PENDING".equalsIgnoreCase(existing.getStatus())) {
                return ApiResponse.error("A connection request is already pending between you two.");
            }
            existing.setStatus("PENDING");
            existing.setSender(sender);
            existing.setReceiver(receiver);
            existing.setUpdatedAt(LocalDateTime.now());
            Connection saved = connectionRepository.save(existing);

            dispatchRequestNotification(sender, receiver, saved);
            return ApiResponse.success("Connection request sent!", ConnectionResponse.fromEntity(saved));
        }

        Connection conn = new Connection();
        conn.setSender(sender);
        conn.setReceiver(receiver);
        conn.setStatus("PENDING");
        conn.setCreatedAt(LocalDateTime.now());
        conn.setUpdatedAt(LocalDateTime.now());

        Connection saved = connectionRepository.save(conn);
        dispatchRequestNotification(sender, receiver, saved);

        return ApiResponse.success("Connection request sent successfully!", ConnectionResponse.fromEntity(saved));
    }

    private void dispatchRequestNotification(User sender, User receiver, Connection conn) {
        String msg = sender.getFullName() + " sent you a connection request.";
        notificationService.createAndDispatch(
                receiver,
                sender,
                "CONNECTION_REQUEST",
                "CONNECTIONS",
                msg,
                "Connect with " + sender.getFullName() + " from " + sender.getCollege(),
                conn.getId(),
                "/network",
                "🤝 New Connection Request from " + sender.getFullName()
        );
        realtimeEventService.sendToUser(receiver.getId(), "network-update", Map.of("action", "REQUEST_RECEIVED"));
        realtimeEventService.sendToUser(sender.getId(), "network-update", Map.of("action", "REQUEST_SENT"));
    }

    public ApiResponse<ConnectionResponse> respondToRequest(Long requestId, Long currentUserId, String action) {
        Optional<Connection> connOpt = connectionRepository.findById(requestId);
        if (connOpt.isEmpty()) {
            return ApiResponse.error("Connection request not found.");
        }

        Connection conn = connOpt.get();
        if (!conn.getReceiver().getId().equals(currentUserId)) {
            return ApiResponse.error("Unauthorized: Only the recipient can accept or reject this request.");
        }

        if ("ACCEPT".equalsIgnoreCase(action)) {
            conn.setStatus("ACCEPTED");
        } else if ("REJECT".equalsIgnoreCase(action)) {
            conn.setStatus("REJECTED");
        } else {
            return ApiResponse.error("Invalid action. Allowed values: ACCEPT, REJECT.");
        }

        conn.setUpdatedAt(LocalDateTime.now());
        Connection updated = connectionRepository.save(conn);

        if ("ACCEPT".equalsIgnoreCase(action)) {
            User receiver = conn.getReceiver(); // Who accepted
            User originalSender = conn.getSender(); // Who gets notified
            String msg = receiver.getFullName() + " accepted your connection request.";
            notificationService.createAndDispatch(
                    originalSender,
                    receiver,
                    "CONNECTION_ACCEPTED",
                    "CONNECTIONS",
                    msg,
                    "You are now connected with " + receiver.getFullName() + " and can message freely.",
                    updated.getId(),
                    "/profile/" + receiver.getId(),
                    "🎉 " + receiver.getFullName() + " accepted your connection request!"
            );
        }

        realtimeEventService.sendToUser(conn.getSender().getId(), "network-update", Map.of("action", action));
        realtimeEventService.sendToUser(conn.getReceiver().getId(), "network-update", Map.of("action", action));

        String msg = "ACCEPT".equalsIgnoreCase(action) ? "Connection request accepted!" : "Connection request declined.";
        return ApiResponse.success(msg, ConnectionResponse.fromEntity(updated));
    }

    @Transactional
    public ApiResponse<String> cancelRequest(Long requestId, Long currentUserId) {
        Optional<Connection> connOpt = connectionRepository.findById(requestId);
        if (connOpt.isEmpty()) {
            return ApiResponse.error("Connection request not found.");
        }
        Connection conn = connOpt.get();
        if (!conn.getSender().getId().equals(currentUserId)) {
            return ApiResponse.error("Unauthorized: Only the sender can cancel this request.");
        }
        if (!"PENDING".equalsIgnoreCase(conn.getStatus())) {
            return ApiResponse.error("Only pending requests can be cancelled.");
        }
        Long receiverId = conn.getReceiver().getId();
        connectionRepository.delete(conn);

        realtimeEventService.sendToUser(receiverId, "network-update", Map.of("action", "CANCELLED"));
        realtimeEventService.sendToUser(currentUserId, "network-update", Map.of("action", "CANCELLED"));
        return ApiResponse.success("Connection request cancelled.", null);
    }

    @Transactional
    public ApiResponse<String> removeConnection(Long user1Id, Long user2Id) {
        if (user1Id == null || user2Id == null) {
            return ApiResponse.error("Both user IDs are required.");
        }
        Optional<Connection> connOpt = connectionRepository.findConnectionBetween(user1Id, user2Id);
        if (connOpt.isEmpty()) {
            return ApiResponse.error("Connection not found.");
        }
        connectionRepository.delete(connOpt.get());
        realtimeEventService.sendToUser(user1Id, "network-update", Map.of("action", "REMOVED"));
        realtimeEventService.sendToUser(user2Id, "network-update", Map.of("action", "REMOVED"));
        return ApiResponse.success("Connection removed.", null);
    }

    public ApiResponse<List<ConnectionResponse>> getPendingRequests(Long currentUserId) {
        List<Connection> pending = connectionRepository.findByReceiverIdAndStatusOrderByCreatedAtDesc(currentUserId, "PENDING");
        List<ConnectionResponse> dtos = pending.stream()
                .map(ConnectionResponse::fromEntity)
                .collect(Collectors.toList());
        return ApiResponse.success("Pending requests retrieved.", dtos);
    }

    public ApiResponse<List<ConnectionResponse>> getSentRequests(Long currentUserId) {
        List<Connection> sent = connectionRepository.findBySenderIdAndStatusOrderByCreatedAtDesc(currentUserId, "PENDING");
        List<ConnectionResponse> dtos = sent.stream()
                .map(ConnectionResponse::fromEntity)
                .collect(Collectors.toList());
        return ApiResponse.success("Sent requests retrieved.", dtos);
    }

    public ApiResponse<List<UserResponse>> getConnections(Long currentUserId) {
        List<Connection> activeConns = connectionRepository.findActiveConnectionsForUser(currentUserId);
        List<UserResponse> peers = activeConns.stream()
                .map(conn -> conn.getSender().getId().equals(currentUserId)
                        ? UserResponse.fromUser(conn.getReceiver())
                        : UserResponse.fromUser(conn.getSender()))
                .collect(Collectors.toList());
        return ApiResponse.success("Active connections retrieved.", peers);
    }

    public ApiResponse<Map<String, Object>> getConnectionStatusDetail(Long user1Id, Long user2Id) {
        if (user1Id.equals(user2Id)) {
            return ApiResponse.success("Self", Map.of("status", "SELF"));
        }
        Optional<Connection> connOpt = connectionRepository.findConnectionBetween(user1Id, user2Id);
        if (connOpt.isEmpty()) {
            return ApiResponse.success("No connection", Map.of("status", "NONE"));
        }
        Connection conn = connOpt.get();
        String status = conn.getStatus();
        if ("PENDING".equalsIgnoreCase(status)) {
            status = conn.getSender().getId().equals(user1Id) ? "PENDING_SENT" : "PENDING_RECEIVED";
        }
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("status", status);
        map.put("requestId", conn.getId());
        return ApiResponse.success("Status checked.", map);
    }

    public ApiResponse<String> getConnectionStatus(Long user1Id, Long user2Id) {
        if (user1Id.equals(user2Id)) {
            return ApiResponse.success("Self", "SELF");
        }
        Optional<Connection> connOpt = connectionRepository.findConnectionBetween(user1Id, user2Id);
        if (connOpt.isEmpty()) {
            return ApiResponse.success("No connection", "NONE");
        }
        Connection conn = connOpt.get();
        if ("PENDING".equalsIgnoreCase(conn.getStatus())) {
            if (conn.getSender().getId().equals(user1Id)) {
                return ApiResponse.success("Pending sent", "PENDING_SENT");
            } else {
                return ApiResponse.success("Pending received", "PENDING_RECEIVED");
            }
        }
        return ApiResponse.success("Status checked.", conn.getStatus());
    }

    public ApiResponse<Map<String, Object>> getSummary(Long userId) {
        List<Connection> all = connectionRepository.findAllConnectionsInvolvingUser(userId);
        List<Long> connectedPeerIds = new ArrayList<>();
        Map<Long, Long> pendingSent = new LinkedHashMap<>();
        Map<Long, Long> pendingReceived = new LinkedHashMap<>();

        for (Connection c : all) {
            Long peerId = c.getSender().getId().equals(userId) ? c.getReceiver().getId() : c.getSender().getId();
            if ("ACCEPTED".equalsIgnoreCase(c.getStatus())) {
                connectedPeerIds.add(peerId);
            } else if ("PENDING".equalsIgnoreCase(c.getStatus())) {
                if (c.getSender().getId().equals(userId)) {
                    pendingSent.put(peerId, c.getId());
                } else {
                    pendingReceived.put(peerId, c.getId());
                }
            }
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("connectedPeerIds", connectedPeerIds);
        summary.put("pendingSent", pendingSent);
        summary.put("pendingReceived", pendingReceived);
        summary.put("connectionsCount", connectedPeerIds.size());
        return ApiResponse.success("Connection summary retrieved.", summary);
    }
}
