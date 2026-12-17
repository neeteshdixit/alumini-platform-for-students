package com.alumniconnect.service;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.NotificationDto;
import com.alumniconnect.model.Notification;
import com.alumniconnect.model.NotificationPreference;
import com.alumniconnect.model.User;
import com.alumniconnect.repository.NotificationPreferenceRepository;
import com.alumniconnect.repository.NotificationRepository;
import com.alumniconnect.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationPreferenceRepository preferenceRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final RealtimeEventService realtimeEventService;

    public NotificationService(NotificationRepository notificationRepository,
                               NotificationPreferenceRepository preferenceRepository,
                               UserRepository userRepository,
                               EmailService emailService,
                               RealtimeEventService realtimeEventService) {
        this.notificationRepository = notificationRepository;
        this.preferenceRepository = preferenceRepository;
        this.userRepository = userRepository;
        this.emailService = emailService;
        this.realtimeEventService = realtimeEventService;
    }

    /**
     * Creates a deduplicated in-app notification, pushes real-time SSE update, and triggers HTML email alert.
     */
    public void createAndDispatch(User receiver, User sender, String type, String category,
                                  String message, String previewText, Long referenceId,
                                  String targetUrl, String emailSubject) {
        if (receiver == null || sender == null) return;
        if (receiver.getId().equals(sender.getId())) return; // Never notify self

        // Prevent duplicate notifications (especially rapid re-clicks / re-likes / re-follows)
        boolean duplicate = false;
        if ("POST_LIKE".equals(type) || "NEW_FOLLOW".equals(type) || "CONNECTION_REQUEST".equals(type) || "CONNECTION_ACCEPTED".equals(type)) {
            LocalDateTime cutoff = LocalDateTime.now().minusMinutes(10);
            duplicate = notificationRepository.existsByReceiverIdAndSenderIdAndTypeAndReferenceIdAndCreatedAtAfter(
                    receiver.getId(), sender.getId(), type, referenceId, cutoff);
        }
        if (duplicate) {
            return;
        }

        Notification n = new Notification();
        n.setReceiver(receiver);
        n.setSender(sender);
        n.setType(type);
        n.setCategory(category);
        n.setMessage(message);
        if (previewText != null && !previewText.isBlank()) {
            n.setPreviewText(previewText.length() > 260 ? previewText.substring(0, 260) + "..." : previewText);
        }
        n.setReferenceId(referenceId);
        n.setTargetUrl(targetUrl);
        n.setIsRead(false);
        n.setCreatedAt(LocalDateTime.now());

        Notification saved = notificationRepository.save(n);
        NotificationDto dto = NotificationDto.fromEntity(saved);
        long unreadCount = notificationRepository.countByReceiverIdAndIsReadFalse(receiver.getId());

        // Real-time SSE push
        realtimeEventService.sendToUser(receiver.getId(), "notification", Map.of(
                "notification", dto,
                "unreadCount", unreadCount
        ));

        // Async HTML email notification (respects user's NotificationPreference)
        emailService.sendActivityNotificationEmail(
                receiver,
                sender,
                type,
                emailSubject != null ? emailSubject : "AlumniConnect — " + message,
                message,
                previewText,
                targetUrl
        );
    }

    public ApiResponse<Map<String, Object>> getNotifications(Long userId, String category, int page, int size) {
        if (userId == null) {
            return ApiResponse.error("User ID is required.");
        }

        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(50, Math.max(1, size)));
        Page<Notification> resultPage;
        if (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)) {
            resultPage = notificationRepository.findByReceiverIdAndCategoryOrderByCreatedAtDesc(
                    userId, category.toUpperCase(), pageable);
        } else {
            resultPage = notificationRepository.findByReceiverIdOrderByCreatedAtDesc(userId, pageable);
        }

        List<NotificationDto> items = resultPage.getContent().stream()
                .map(NotificationDto::fromEntity)
                .toList();
        long unreadCount = notificationRepository.countByReceiverIdAndIsReadFalse(userId);

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("notifications", items);
        payload.put("unreadCount", unreadCount);
        payload.put("currentPage", resultPage.getNumber());
        payload.put("hasMore", resultPage.hasNext());
        payload.put("totalElements", resultPage.getTotalElements());

        return ApiResponse.success("Notifications retrieved.", payload);
    }

    public ApiResponse<Long> getUnreadCount(Long userId) {
        if (userId == null) return ApiResponse.error("User ID is required.");
        return ApiResponse.success("Unread count fetched.", notificationRepository.countByReceiverIdAndIsReadFalse(userId));
    }

    @Transactional
    public ApiResponse<Map<String, Object>> markAsRead(Long notificationId, Long userId) {
        Optional<Notification> opt = notificationRepository.findById(notificationId);
        if (opt.isEmpty()) {
            return ApiResponse.error("Notification not found.");
        }
        Notification n = opt.get();
        if (!n.getReceiver().getId().equals(userId)) {
            return ApiResponse.error("Unauthorized: You can only update your own notifications.");
        }
        n.setIsRead(true);
        notificationRepository.save(n);

        long unreadCount = notificationRepository.countByReceiverIdAndIsReadFalse(userId);
        realtimeEventService.sendToUser(userId, "notification-read", Map.of("unreadCount", unreadCount));

        return ApiResponse.success("Notification marked as read.", Map.of(
                "notificationId", notificationId,
                "unreadCount", unreadCount
        ));
    }

    @Transactional
    public ApiResponse<Map<String, Object>> markAllAsRead(Long userId) {
        if (userId == null) return ApiResponse.error("User ID is required.");
        notificationRepository.markAllReadForReceiver(userId);
        realtimeEventService.sendToUser(userId, "notification-read", Map.of("unreadCount", 0L));
        return ApiResponse.success("All notifications marked as read.", Map.of("unreadCount", 0L));
    }

    public ApiResponse<Map<String, Boolean>> getPreferences(Long userId) {
        if (userId == null) return ApiResponse.error("User ID is required.");
        NotificationPreference pref = preferenceRepository.findByUserId(userId)
                .orElseGet(() -> {
                    Optional<User> userOpt = userRepository.findById(userId);
                    if (userOpt.isEmpty()) return new NotificationPreference();
                    return preferenceRepository.save(new NotificationPreference(userOpt.get()));
                });

        return ApiResponse.success("Preferences retrieved.", toPreferenceMap(pref));
    }

    @Transactional
    public ApiResponse<Map<String, Boolean>> updatePreferences(Long userId, Map<String, Boolean> body) {
        if (userId == null) return ApiResponse.error("User ID is required.");
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) return ApiResponse.error("User not found.");

        NotificationPreference pref = preferenceRepository.findByUserId(userId)
                .orElseGet(() -> new NotificationPreference(userOpt.get()));

        if (body.containsKey("emailConnectionRequest")) pref.setEmailConnectionRequest(Boolean.TRUE.equals(body.get("emailConnectionRequest")));
        if (body.containsKey("emailConnectionAccepted")) pref.setEmailConnectionAccepted(Boolean.TRUE.equals(body.get("emailConnectionAccepted")));
        if (body.containsKey("emailNewFollower")) pref.setEmailNewFollower(Boolean.TRUE.equals(body.get("emailNewFollower")));
        if (body.containsKey("emailPostLike")) pref.setEmailPostLike(Boolean.TRUE.equals(body.get("emailPostLike")));
        if (body.containsKey("emailPostComment")) pref.setEmailPostComment(Boolean.TRUE.equals(body.get("emailPostComment")));
        if (body.containsKey("emailPostShare")) pref.setEmailPostShare(Boolean.TRUE.equals(body.get("emailPostShare")));
        if (body.containsKey("emailNewPost")) pref.setEmailNewPost(Boolean.TRUE.equals(body.get("emailNewPost")));

        NotificationPreference saved = preferenceRepository.save(pref);
        return ApiResponse.success("Notification preferences saved!", toPreferenceMap(saved));
    }

    private Map<String, Boolean> toPreferenceMap(NotificationPreference pref) {
        Map<String, Boolean> map = new LinkedHashMap<>();
        map.put("emailConnectionRequest", Boolean.TRUE.equals(pref.getEmailConnectionRequest()));
        map.put("emailConnectionAccepted", Boolean.TRUE.equals(pref.getEmailConnectionAccepted()));
        map.put("emailNewFollower", Boolean.TRUE.equals(pref.getEmailNewFollower()));
        map.put("emailPostLike", Boolean.TRUE.equals(pref.getEmailPostLike()));
        map.put("emailPostComment", Boolean.TRUE.equals(pref.getEmailPostComment()));
        map.put("emailPostShare", Boolean.TRUE.equals(pref.getEmailPostShare()));
        map.put("emailNewPost", Boolean.TRUE.equals(pref.getEmailNewPost()));
        return map;
    }
}
