package com.taskwell.notification.repository;

import com.taskwell.notification.entity.Notification;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface NotificationRepository
    extends JpaRepository<Notification, Long>, JpaSpecificationExecutor<Notification> {

  Page<Notification> findByIsReadOrderByUpdatedOnDesc(boolean isRead, Pageable pageable);

  Page<Notification> findAllByOrderByIsReadAscUpdatedOnDesc(Pageable pageable);

  Page<Notification> findByAccountIdOrderByIsReadAscUpdatedOnDesc(
      Long accountId, Pageable pageable);

  Page<Notification> findByAccountIdAndIsReadOrderByUpdatedOnDesc(
      Long accountId, boolean isRead, Pageable pageable);

  List<Notification> findByIdInAndAccountId(List<Long> ids, Long accountId);

  long countByAccountIdAndIsReadFalse(Long accountId);

  long countByIsReadFalse();
}
