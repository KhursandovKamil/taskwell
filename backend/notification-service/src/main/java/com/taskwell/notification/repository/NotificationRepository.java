package com.taskwell.notification.repository;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.taskwell.notification.entity.Notification;

public interface NotificationRepository extends JpaRepository<Notification, Long>, JpaSpecificationExecutor<Notification> {

    java.util.List<Notification> findByIsReadOrderByCreatedOnDesc(boolean isRead, Pageable pageable);

    long countByIsRead(boolean isRead);
}
