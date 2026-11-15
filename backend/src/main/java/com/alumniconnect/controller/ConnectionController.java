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
    public ResponseEntity<ApiResponse<ConnectionResponse>> respond(
            @RequestBody Map<String, Object> body) {
        Long requestId = Long.valueOf(body.get("requestId").toString());
        Long currentUserId = Long.valueOf(body.get("currentUserId").toString());
        String action = body.get("action").toString();

        ApiResponse<ConnectionResponse> resp = connectionService.respondToRequest(requestId, currentUserId, action);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/pending/{userId}")
    public ResponseEntity<ApiResponse<List<ConnectionResponse>>> getPendingRequests(@PathVariable Long userId) {
        ApiResponse<List<ConnectionResponse>> resp = connectionService.getPendingRequests(userId);
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/list/{userId}")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getConnections(@PathVariable Long userId) {
        ApiResponse<List<UserResponse>> resp = connectionService.getConnections(userId);
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/status")
    public ResponseEntity<ApiResponse<String>> getStatus(
            @RequestParam("user1") Long user1,
            @RequestParam("user2") Long user2) {
        ApiResponse<String> resp = connectionService.getConnectionStatus(user1, user2);
        return ResponseEntity.ok(resp);
    }
}
