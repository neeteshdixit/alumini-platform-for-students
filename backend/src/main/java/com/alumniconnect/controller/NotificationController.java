package com.alumniconnect.controller;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> getNotifications(
            @RequestParam("userId") Long userId,
            @RequestParam(value = "category", defaultValue = "ALL") String category,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "15") int size) {
        ApiResponse<Map<String, Object>> resp = notificationService.getNotifications(userId, category, page, size);
        if (!resp.isSuccess()) return ResponseEntity.badRequest().body(resp);
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Long>> getUnreadCount(@RequestParam("userId") Long userId) {
        ApiResponse<Long> resp = notificationService.getUnreadCount(userId);
        if (!resp.isSuccess()) return ResponseEntity.badRequest().body(resp);
        return ResponseEntity.ok(resp);
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<ApiResponse<Map<String, Object>>> markAsRead(
            @PathVariable Long id,
            @RequestParam("userId") Long userId) {
        ApiResponse<Map<String, Object>> resp = notificationService.markAsRead(id, userId);
        if (!resp.isSuccess()) return ResponseEntity.badRequest().body(resp);
        return ResponseEntity.ok(resp);
    }

    @PutMapping("/read-all")
    public ResponseEntity<ApiResponse<Map<String, Object>>> markAllAsRead(@RequestParam("userId") Long userId) {
        ApiResponse<Map<String, Object>> resp = notificationService.markAllAsRead(userId);
        if (!resp.isSuccess()) return ResponseEntity.badRequest().body(resp);
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/preferences")
    public ResponseEntity<ApiResponse<Map<String, Boolean>>> getPreferences(@RequestParam("userId") Long userId) {
        ApiResponse<Map<String, Boolean>> resp = notificationService.getPreferences(userId);
        if (!resp.isSuccess()) return ResponseEntity.badRequest().body(resp);
        return ResponseEntity.ok(resp);
    }

    @PutMapping("/preferences")
    public ResponseEntity<ApiResponse<Map<String, Boolean>>> updatePreferences(
            @RequestParam("userId") Long userId,
            @RequestBody Map<String, Boolean> preferences) {
        ApiResponse<Map<String, Boolean>> resp = notificationService.updatePreferences(userId, preferences);
        if (!resp.isSuccess()) return ResponseEntity.badRequest().body(resp);
        return ResponseEntity.ok(resp);
    }
}
