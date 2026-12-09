package com.taskwell.notification.service;

import com.taskwell.common.dto.NotificationCreateDTO;
import com.taskwell.common.dto.NotificationDTO;
import com.taskwell.notification.controller.ReadStatus;
import com.taskwell.notification.entity.Notification;
import com.taskwell.notification.exception.NotificationAccessDeniedException;
import com.taskwell.notification.kafka.NotificationDTOProducer;
import com.taskwell.notification.repository.NotificationRepository;
import com.taskwell.notification.security.AccountContext;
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
  private final NotificationEntityMapper mapper;

  @Transactional(readOnly = true)
  public Page<NotificationDTO> findNotifications(ReadStatus readStatus, Pageable pageable) {
    Long accountId = parseAccountId(AccountContext.getAccountIdOrNull());
    if (accountId == null) {
      return Page.empty(pageable);
    }

    Page<Notification> page =
        readStatus == null
            ? repository.findByAccountIdOrderByIsReadAscUpdatedOnDesc(accountId, pageable)
            : repository.findByAccountIdAndIsReadOrderByUpdatedOnDesc(
                accountId, readStatus == ReadStatus.READ, pageable);

    return page.map(this.mapper::toDTO);
  }

  @Transactional
  public Optional<NotificationDTO> markRead(Long id) {
    Long accountId = parseAccountId(AccountContext.getAccountIdOrNull());

    Notification notification = repository.findById(id).orElse(null);
    if (notification == null) {
      return Optional.empty();
    }
    if (accountId == null || !accountId.equals(notification.getAccountId())) {
      throw new NotificationAccessDeniedException("Notification belongs to a different account");
    }

    notification.setRead(true);
    return Optional.of(this.mapper.toDTO(repository.save(notification)));
  }

  @Transactional(readOnly = true)
  public long getUnreadCount() {
    Long accountId = parseAccountId(AccountContext.getAccountIdOrNull());
    if (accountId == null) {
      return 0;
    }
    return repository.countByAccountIdAndIsReadFalse(accountId);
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
    Long accountId = parseAccountId(AccountContext.getAccountIdOrNull());
    if (accountId == null) {
      return;
    }
    List<Notification> notifications = repository.findByIdInAndAccountId(ids, accountId);
    repository.deleteAllInBatch(notifications);
  }

  @Transactional
  public NotificationDTO createFromEvent(NotificationCreateDTO event) {
    if (event.accountId() == null) {
      throw new IllegalArgumentException("Notification event has no accountId: " + event);
    }

    Notification notification = toEntity(event);

    notification.setRead(false);

    Notification saved = repository.save(notification);

    log.info("Persisted notification {} for event {}", saved.getId(), event);

    var dto = this.mapper.toDTO(saved);

    // TODO: use Outbox pattern
    this.producer.sendNotification(dto);

    return dto;
  }

  private void bulkUpdateIsRead(List<Long> ids, boolean isRead) {
    Long accountId = parseAccountId(AccountContext.getAccountIdOrNull());
    if (accountId == null) {
      return;
    }
    List<Notification> notifications = repository.findByIdInAndAccountId(ids, accountId);

    for (Notification notification : notifications) {
      notification.setRead(isRead);
    }

    repository.saveAll(notifications);
  }

  private Notification toEntity(NotificationCreateDTO event) {
    if (event == null) {
      return null;
    }

    Notification notification = new Notification();

    notification.setEntityType(event.entityType());
    notification.setEntityId(event.entityId());
    notification.setEventName(event.eventName());
    notification.setAccountId(event.accountId());
    notification.setRead(false);

    return notification;
  }

  private Long parseAccountId(String accountId) {
    if (accountId == null) {
      return null;
    }
    try {
      return Long.valueOf(accountId);
    } catch (NumberFormatException e) {
      return null;
    }
  }
}
