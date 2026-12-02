package com.taskwell.notification.controller;

import com.taskwell.notification.dto.BulkNotificationRequest;
import com.taskwell.notification.dto.NotificationDTO;
import com.taskwell.notification.service.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private static final Logger log = LoggerFactory.getLogger(NotificationController.class);

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public Page<NotificationDTO> findAll(
            @RequestParam(required = false) Boolean isRead,
            @PageableDefault(size = 20) Pageable pageable) {
        log.debug("Fetching notifications: isRead={} pageable={}", isRead, pageable);
        return notificationService.findNotifications(isRead, pageable);
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<NotificationDTO> markRead(@PathVariable Long id) {
        return notificationService
                .markRead(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/bulk/read")
    public ResponseEntity<Void> bulkRead(@RequestBody BulkNotificationRequest request) {
        notificationService.bulkRead(request.ids());
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/bulk/unread")
    public ResponseEntity<Void> bulkUnread(@RequestBody BulkNotificationRequest request) {
        notificationService.bulkUnread(request.ids());
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/bulk/delete")
    public ResponseEntity<Void> bulkDelete(@RequestBody BulkNotificationRequest request) {
        notificationService.bulkDelete(request.ids());
        return ResponseEntity.noContent().build();
    }
}
