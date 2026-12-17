package com.alumniconnect.controller;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.ConnectionRequestDto;
import com.alumniconnect.dto.ConnectionResponse;
import com.alumniconnect.dto.UserResponse;
import com.alumniconnect.service.ConnectionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/connections")
public class ConnectionController {

    private final ConnectionService connectionService;

    public ConnectionController(ConnectionService connectionService) {
        this.connectionService = connectionService;
    }

    @PostMapping("/request")
    public ResponseEntity<ApiResponse<ConnectionResponse>> sendRequest(@RequestBody ConnectionRequestDto dto) {
        ApiResponse<ConnectionResponse> resp = connectionService.sendRequest(dto.getSenderId(), dto.getReceiverId());
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/respond")
    public ResponseEntity<ApiResponse<ConnectionResponse>> respond(@RequestBody Map<String, Object> body) {
        Long requestId = Long.valueOf(body.get("requestId").toString());
        Long currentUserId = Long.valueOf(body.get("currentUserId").toString());
        String action = body.get("action").toString();

        ApiResponse<ConnectionResponse> resp = connectionService.respondToRequest(requestId, currentUserId, action);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @DeleteMapping("/cancel/{requestId}")
    public ResponseEntity<ApiResponse<String>> cancelRequest(
            @PathVariable Long requestId,
            @RequestParam("userId") Long userId) {
        ApiResponse<String> resp = connectionService.cancelRequest(requestId, userId);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @DeleteMapping("/remove")
    public ResponseEntity<ApiResponse<String>> removeConnection(
            @RequestParam("user1") Long user1,
            @RequestParam("user2") Long user2) {
        ApiResponse<String> resp = connectionService.removeConnection(user1, user2);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/pending/{userId}")
    public ResponseEntity<ApiResponse<List<ConnectionResponse>>> getPendingRequests(@PathVariable Long userId) {
        return ResponseEntity.ok(connectionService.getPendingRequests(userId));
    }

    @GetMapping("/sent/{userId}")
    public ResponseEntity<ApiResponse<List<ConnectionResponse>>> getSentRequests(@PathVariable Long userId) {
        return ResponseEntity.ok(connectionService.getSentRequests(userId));
    }

    @GetMapping("/list/{userId}")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getConnections(@PathVariable Long userId) {
        return ResponseEntity.ok(connectionService.getConnections(userId));
    }

    @GetMapping("/status")
    public ResponseEntity<ApiResponse<String>> getStatus(
            @RequestParam("user1") Long user1,
            @RequestParam("user2") Long user2) {
        return ResponseEntity.ok(connectionService.getConnectionStatus(user1, user2));
    }

    @GetMapping("/status-detail")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStatusDetail(
            @RequestParam("user1") Long user1,
            @RequestParam("user2") Long user2) {
        return ResponseEntity.ok(connectionService.getConnectionStatusDetail(user1, user2));
    }

    @GetMapping("/summary/{userId}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getSummary(@PathVariable Long userId) {
        return ResponseEntity.ok(connectionService.getSummary(userId));
    }
}
