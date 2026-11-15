package com.alumniconnect.service;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.ConnectionResponse;
import com.alumniconnect.dto.UserResponse;
import com.alumniconnect.model.Connection;
import com.alumniconnect.model.User;
import com.alumniconnect.repository.ConnectionRepository;
import com.alumniconnect.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ConnectionService {

    private final ConnectionRepository connectionRepository;
    private final UserRepository userRepository;

    public ConnectionService(ConnectionRepository connectionRepository, UserRepository userRepository) {
        this.connectionRepository = connectionRepository;
        this.userRepository = userRepository;
    }

    public ApiResponse<ConnectionResponse> sendRequest(Long senderId, Long receiverId) {
        if (senderId.equals(receiverId)) {
            return ApiResponse.error("You cannot send a connection request to yourself.");
        }

        Optional<User> senderOpt = userRepository.findById(senderId);
        Optional<User> receiverOpt = userRepository.findById(receiverId);

        if (senderOpt.isEmpty() || receiverOpt.isEmpty()) {
            return ApiResponse.error("Sender or receiver not found.");
        }

        Optional<Connection> existingOpt = connectionRepository.findConnectionBetween(senderId, receiverId);
        if (existingOpt.isPresent()) {
            Connection existing = existingOpt.get();
            if ("ACCEPTED".equalsIgnoreCase(existing.getStatus())) {
                return ApiResponse.error("You are already connected with this user.");
            }
            if ("PENDING".equalsIgnoreCase(existing.getStatus())) {
                return ApiResponse.error("A connection request is already pending between you two.");
            }
            // If previously rejected, re-open as pending
            existing.setStatus("PENDING");
            existing.setSender(senderOpt.get());
            existing.setReceiver(receiverOpt.get());
            existing.setUpdatedAt(LocalDateTime.now());
            Connection saved = connectionRepository.save(existing);
            return ApiResponse.success("Connection request re-sent!", ConnectionResponse.fromEntity(saved));
        }

        Connection conn = new Connection();
        conn.setSender(senderOpt.get());
        conn.setReceiver(receiverOpt.get());
        conn.setStatus("PENDING");
        conn.setCreatedAt(LocalDateTime.now());
        conn.setUpdatedAt(LocalDateTime.now());

        Connection saved = connectionRepository.save(conn);
        return ApiResponse.success("Connection request sent successfully!", ConnectionResponse.fromEntity(saved));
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
        String msg = "ACCEPT".equalsIgnoreCase(action) ? "Connection request accepted!" : "Connection request declined.";
        return ApiResponse.success(msg, ConnectionResponse.fromEntity(updated));
    }

    public ApiResponse<List<ConnectionResponse>> getPendingRequests(Long currentUserId) {
        List<Connection> pending = connectionRepository.findByReceiverIdAndStatusOrderByCreatedAtDesc(currentUserId, "PENDING");
        List<ConnectionResponse> dtos = pending.stream()
                .map(ConnectionResponse::fromEntity)
                .collect(Collectors.toList());
        return ApiResponse.success("Pending requests retrieved.", dtos);
    }

    public ApiResponse<List<UserResponse>> getConnections(Long currentUserId) {
        List<Connection> activeConns = connectionRepository.findActiveConnectionsForUser(currentUserId);
        List<UserResponse> peers = activeConns.stream()
                .map(conn -> {
                    if (conn.getSender().getId().equals(currentUserId)) {
                        return UserResponse.fromUser(conn.getReceiver());
                    } else {
                        return UserResponse.fromUser(conn.getSender());
                    }
                })
                .collect(Collectors.toList());
        return ApiResponse.success("Active connections retrieved.", peers);
    }

    public ApiResponse<String> getConnectionStatus(Long user1Id, Long user2Id) {
        if (user1Id.equals(user2Id)) {
            return ApiResponse.success("Self", "SELF");
        }
        Optional<Connection> connOpt = connectionRepository.findConnectionBetween(user1Id, user2Id);
        if (connOpt.isEmpty()) {
            return ApiResponse.success("Not connected", "NONE");
        }

        Connection conn = connOpt.get();
        if ("ACCEPTED".equalsIgnoreCase(conn.getStatus())) {
            return ApiResponse.success("Connected", "CONNECTED");
        }
        if ("PENDING".equalsIgnoreCase(conn.getStatus())) {
            if (conn.getSender().getId().equals(user1Id)) {
                return ApiResponse.success("Request sent", "PENDING_SENT");
            } else {
                return ApiResponse.success("Request received", "PENDING_RECEIVED");
            }
        }
        return ApiResponse.success("Status: " + conn.getStatus(), conn.getStatus());
    }
}
