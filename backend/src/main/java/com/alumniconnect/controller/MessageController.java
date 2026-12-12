package com.alumniconnect.controller;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.ChatConversationSummary;
import com.alumniconnect.dto.ChatSessionResponse;
import com.alumniconnect.dto.SendMessageRequest;
import com.alumniconnect.service.MessageService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/messages")
public class MessageController {

    private final MessageService messageService;

    public MessageController(MessageService messageService) {
        this.messageService = messageService;
    }

    @GetMapping("/conversations")
    public ResponseEntity<ApiResponse<List<ChatConversationSummary>>> getConversations(
            @RequestParam("userId") Long userId) {
        ApiResponse<List<ChatConversationSummary>> resp = messageService.getConversations(userId);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Long>> getUnreadCount(@RequestParam("userId") Long userId) {
        ApiResponse<Long> resp = messageService.getUnreadCount(userId);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/chat")
    public ResponseEntity<ApiResponse<ChatSessionResponse>> getChatSession(
            @RequestParam("user1") Long user1,
            @RequestParam("user2") Long user2) {
        ApiResponse<ChatSessionResponse> resp = messageService.getChatSession(user1, user2);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/send")
    public ResponseEntity<ApiResponse<ChatSessionResponse>> sendMessage(
            @RequestBody SendMessageRequest request) {
        ApiResponse<ChatSessionResponse> resp = messageService.sendMessage(request);
        if (!resp.isSuccess()) {
            if (resp.getMessage() != null && resp.getMessage().contains("expired")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(resp);
            }
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }
}
