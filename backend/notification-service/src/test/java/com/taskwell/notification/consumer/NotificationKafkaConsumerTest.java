package com.taskwell.notification.consumer;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.taskwell.notification.dto.NotificationEvent;
import com.taskwell.notification.service.NotificationService;
import com.taskwell.task.kafka.TaskNotificationEvent;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class NotificationKafkaConsumerTest {

    @Mock private NotificationService notificationService;

    private NotificationKafkaConsumer consumer;

    @BeforeEach
    void setUp() {
        consumer = new NotificationKafkaConsumer(notificationService);
    }

    @Test
    void consumeShouldMapTaskEventAndDelegateToNotificationService() {
        TaskNotificationEvent event =
                new TaskNotificationEvent(
                        "task",
                        10L,
                        "Task created",
                        "created",
                        "/tasks/10"
                );

        consumer.consume(event);

        verify(notificationService)
                .createFromEvent(
                        new NotificationEvent(
                                "task",
                                10L,
                                "Task created",
                                "created",
                                "/tasks/10"
                        )
                );
    }

    @Test
    void consumeShouldSkipNullEventWithoutCallingService() {
        consumer.consume(null);

        verify(notificationService, never()).createFromEvent(any());
    }
}
