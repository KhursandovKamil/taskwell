package com.taskwell.notification.service;

import com.taskwell.notification.dto.NotificationDTO;
import com.taskwell.notification.dto.NotificationEvent;
import com.taskwell.notification.entity.Notification;
import java.util.List;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

@Mapper(
        unmappedTargetPolicy = ReportingPolicy.IGNORE,
        componentModel = org.mapstruct.MappingConstants.ComponentModel.SPRING)
public interface NotificationEntityMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "createdOn", ignore = true)
    @Mapping(target = "updatedOn", ignore = true)
    @Mapping(target = "read", ignore = true)
    Notification toEntity(NotificationEvent event);

    @Mapping(target = "insertedOn", source = "createdOn")
    @Mapping(target = "isRead", source = "read")
    NotificationDTO toDTO(Notification entity);

    List<NotificationDTO> toDTOs(List<Notification> entities);
}
