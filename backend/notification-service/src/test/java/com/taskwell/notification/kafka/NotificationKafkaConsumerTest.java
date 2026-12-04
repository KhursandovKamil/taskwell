package com.taskwell.notification.kafka;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.taskwell.common.dto.NotificationCreateDTO;
import com.taskwell.notification.service.NotificationService;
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
    void consumeShouldPersistNotificationCreateDtoDirectly() {
        NotificationCreateDTO event = new NotificationCreateDTO("task", 10L, "created");

        consumer.consume(event);

        verify(notificationService).createFromEvent(event);
    }

    @Test
    void consumeShouldSkipNullEventWithoutCallingService() {
        consumer.consume(null);

        verify(notificationService, never()).createFromEvent(any());
    }
}
