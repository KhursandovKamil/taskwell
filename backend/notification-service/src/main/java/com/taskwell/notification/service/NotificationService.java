package com.taskwell.notification.service;

import com.taskwell.notification.dto.NotificationDTO;
import com.taskwell.notification.dto.NotificationEvent;
import com.taskwell.notification.entity.Notification;
import com.taskwell.notification.repository.NotificationRepository;
import java.util.List;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository repository;
    private final NotificationEntityMapper mapper;

    public NotificationService(NotificationRepository repository, NotificationEntityMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public Page<NotificationDTO> findNotifications(Boolean isRead, Pageable pageable) {
        if (isRead != null) {
            List<NotificationDTO> content =
                    mapper.toDTOs(repository.findByIsReadOrderByCreatedOnDesc(isRead, pageable));
            long total = repository.countByIsRead(isRead);
            return new PageImpl<>(content, pageable, total);
        }
        return repository.findAll(pageable).map(mapper::toDTO);
    }

    @Transactional
    public Optional<NotificationDTO> markRead(Long id) {
        return repository
                .findById(id)
                .map(
                        notification -> {
                            notification.setRead(true);
                            return mapper.toDTO(repository.save(notification));
                        });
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
    public NotificationDTO createFromEvent(NotificationEvent event) {
        Notification notification = mapper.toEntity(event);
        notification.setRead(false);
        Notification saved = repository.save(notification);
        log.info("Persisted notification {} for event {}", saved.getId(), event);
        return mapper.toDTO(saved);
    }

    private void bulkUpdateIsRead(List<Long> ids, boolean isRead) {
        List<Notification> notifications = repository.findAllById(ids);
        for (Notification notification : notifications) {
            notification.setRead(isRead);
        }
        repository.saveAll(notifications);
    }
}
