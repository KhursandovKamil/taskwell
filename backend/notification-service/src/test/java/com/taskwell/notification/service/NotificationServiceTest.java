package com.taskwell.notification.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.taskwell.notification.controller.ReadStatus;
import com.taskwell.notification.dto.NotificationDTO;
import com.taskwell.notification.dto.NotificationEvent;
import com.taskwell.notification.entity.Notification;
import com.taskwell.notification.repository.NotificationRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock private NotificationRepository repository;
    @Mock private NotificationEntityMapper mapper;
    @InjectMocks private NotificationService notificationService;
    private Notification notification;

    @BeforeEach
    void setUp() {
        notification =
                new Notification(
                        "task", 101L, "Task created", "Task 'x' was created", "/tasks/101");

        notification.setId(1L);
    }

    @Test
    void findNotificationsWithoutFilterReturnsAllPage() {
        Pageable pageable = PageRequest.of(0, 20);
        Page<Notification> page = new PageImpl<>(List.of(notification), pageable, 1);

        when(repository.findAllByOrderByIsReadAscUpdatedOnDesc(pageable)).thenReturn(page);
        when(mapper.toDTO(notification)).thenReturn(expectedDto());

        Page<NotificationDTO> result = notificationService.findNotifications(null, pageable);

        assertThat(result).hasSize(1);
        assertThat(result.getTotalElements()).isEqualTo(1);
        assertThat(result.getContent().get(0).title()).isEqualTo("Task created");
        verify(repository).findAllByOrderByIsReadAscUpdatedOnDesc(pageable);
    }

    @Test
    void findNotificationsFilteredByReadReturnsMatchingPage() {
        Pageable pageable = PageRequest.of(0, 20);
        Page<Notification> page = new PageImpl<>(List.of(notification), pageable, 1);

        when(repository.findByIsReadOrderByUpdatedOnDesc(true, pageable)).thenReturn(page);
        when(mapper.toDTO(notification)).thenReturn(expectedDto());

        Page<NotificationDTO> result =
                notificationService.findNotifications(ReadStatus.READ, pageable);

        assertThat(result).hasSize(1);
        assertThat(result.getTotalElements()).isEqualTo(1L);
        verify(repository).findByIsReadOrderByUpdatedOnDesc(true, pageable);
    }

    @Test
    void markReadShouldMarkNotificationAndReturnDto() {
        when(repository.findById(1L)).thenReturn(Optional.of(notification));
        when(repository.save(notification)).thenReturn(notification);
        when(mapper.toDTO(notification)).thenReturn(expectedDto());

        Optional<NotificationDTO> result = notificationService.markRead(1L);

        assertThat(result).isPresent();
        assertThat(result.get().isRead()).isFalse();
        assertThat(notification.isRead()).isTrue();
        verify(repository).save(notification);
    }

    @Test
    void markReadShouldReturnEmptyWhenNotFound() {
        when(repository.findById(999L)).thenReturn(Optional.empty());

        assertThat(notificationService.markRead(999L)).isEmpty();
        verify(repository, never()).save(notification);
    }

    @Test
    void bulkReadShouldMarkAllFoundAsRead() {
        when(repository.findAllById(List.of(1L, 2L))).thenReturn(List.of(notification));

        notificationService.bulkRead(List.of(1L, 2L));

        assertThat(notification.isRead()).isTrue();
        verify(repository).saveAll(List.of(notification));
    }

    @Test
    void bulkUnreadShouldMarkAllFoundAsUnread() {
        notification.setRead(true);
        when(repository.findAllById(List.of(1L))).thenReturn(List.of(notification));

        notificationService.bulkUnread(List.of(1L));

        assertThat(notification.isRead()).isFalse();
        verify(repository).saveAll(List.of(notification));
    }

    @Test
    void bulkDeleteShouldDeleteAllIds() {
        notificationService.bulkDelete(List.of(1L, 2L));

        verify(repository).deleteAllByIdInBatch(List.of(1L, 2L));
    }

    @Test
    void createFromEventShouldPersistUnreadNotification() {
        NotificationEvent event =
                new NotificationEvent(
                        "task", 201L, "Task created", "Task 'x' was created", "/tasks/201");

        when(mapper.toEntity(event)).thenReturn(notification);
        when(repository.save(notification)).thenReturn(notification);
        when(mapper.toDTO(notification)).thenReturn(expectedDto());

        NotificationDTO result = notificationService.createFromEvent(event);

        assertThat(notification.isRead()).isFalse();
        assertThat(result.title()).isEqualTo("Task created");
        verify(repository).save(notification);
    }

    @Test
    void createFromEventWithNullMessageAndUrl() {
        Notification n = new Notification("task", 3L, "Task deleted", null, null);
        n.setId(3L);
        NotificationEvent event = new NotificationEvent("task", 3L, "Task deleted", null, null);

        when(mapper.toEntity(event)).thenReturn(n);
        when(repository.save(n)).thenReturn(n);
        when(mapper.toDTO(n))
                .thenReturn(
                        new NotificationDTO(
                                3L, "task", 3L, false, null, null, "Task deleted", null, null));

        NotificationDTO result = notificationService.createFromEvent(event);

        assertThat(result.message()).isNull();
        assertThat(result.url()).isNull();
    }

    private NotificationDTO expectedDto() {
        return new NotificationDTO(
                1L,
                "task",
                101L,
                false,
                LocalDateTime.now(),
                LocalDateTime.now(),
                "Task created",
                "Task 'x' was created",
                "/tasks/101");
    }
}
