package com.taskwell.notification.repository;

import com.taskwell.notification.entity.Notification;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface NotificationRepository
        extends JpaRepository<Notification, Long>, JpaSpecificationExecutor<Notification> {

    java.util.List<Notification> findAllByOrderByIsReadAscUpdatedOnDesc(
            boolean isRead, Pageable pageable);

    long countByIsRead(boolean isRead);
}
