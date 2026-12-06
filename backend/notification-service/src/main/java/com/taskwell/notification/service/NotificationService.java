package com.taskwell.notification.service;

import com.taskwell.common.dto.NotificationCreateDTO;
import com.taskwell.common.dto.NotificationDTO;
import com.taskwell.notification.controller.ReadStatus;
import com.taskwell.notification.entity.Notification;
import com.taskwell.notification.kafka.NotificationDTOProducer;
import com.taskwell.notification.repository.NotificationRepository;
import java.util.List;
import java.util.Optional;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@AllArgsConstructor
public class NotificationService {

  private final NotificationRepository repository;
  private final NotificationDTOProducer producer;

  @Transactional(readOnly = true)
  public Page<NotificationDTO> findNotifications(ReadStatus readStatus, Pageable pageable) {
    Page<Notification> page =
        readStatus == null
            ? repository.findAllByOrderByIsReadAscUpdatedOnDesc(pageable)
            : repository.findByIsReadOrderByUpdatedOnDesc(readStatus == ReadStatus.READ, pageable);

    return page.map(this::toDTO);
  }

  @Transactional
  public Optional<NotificationDTO> markRead(Long id) {
    return repository
        .findById(id)
        .map(notification -> {
          notification.setRead(true);
          return toDTO(repository.save(notification));
        });
  }

  @Transactional(readOnly = true)
  public long getUnreadCount() {
    return repository.countByIsReadFalse();
  }

  @Transactional
  public void bulkRead(List<Long> ids) {
    bulkUpdateIsRead(ids, true);
  }

  @Transactional
  public void bulkUnread(List<Long> ids) {
    bulkUpdateIsRead(ids, false);
  }

  @Transactional
  public void bulkDelete(List<Long> ids) {
    repository.deleteAllByIdInBatch(ids);
  }

  @Transactional
  public NotificationDTO createFromEvent(NotificationCreateDTO event) {
    Notification notification = toEntity(event);

    notification.setRead(false);

    Notification saved = repository.save(notification);

    log.info("Persisted notification {} for event {}", saved.getId(), event);

    var dto = toDTO(saved);

    // TODO: use Outbox pattern
    this.producer.sendNotification(dto);

    return dto;
  }

  private void bulkUpdateIsRead(List<Long> ids, boolean isRead) {
    List<Notification> notifications = repository.findAllById(ids);

    for (Notification notification : notifications) {
      notification.setRead(isRead);
    }

    repository.saveAll(notifications);
  }

  private NotificationDTO toDTO(Notification entity) {
    if (entity == null) {
      return null;
    }
    return new NotificationDTO(
        entity.getId(),
        entity.getEntityType(),
        entity.getEntityId(),
        entity.getEventName(),
        entity.isRead(),
        entity.getCreatedOn(),
        entity.getUpdatedOn());
  }

  private Notification toEntity(NotificationCreateDTO event) {
    if (event == null) {
      return null;
    }
    Notification notification = new Notification();
    notification.setEntityType(event.entityType());
    notification.setEntityId(event.entityId());
    notification.setEventName(event.eventName());
    notification.setRead(false);
    notification.setTitle("Notification");
    notification.setMessage(null);
    return notification;
  }
}
