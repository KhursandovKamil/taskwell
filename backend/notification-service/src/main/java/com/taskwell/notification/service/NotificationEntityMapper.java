package com.taskwell.notification.service;

import com.taskwell.common.dto.NotificationCreateDTO;
import com.taskwell.common.dto.NotificationDTO;
import com.taskwell.notification.entity.Notification;
import java.util.List;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

@Mapper(
    unmappedTargetPolicy = ReportingPolicy.IGNORE,
    componentModel = org.mapstruct.MappingConstants.ComponentModel.SPRING)
public interface NotificationEntityMapper {

  Notification toEntity(NotificationCreateDTO dto);

  @Mapping(target = "isRead", source = "read")
  NotificationDTO toDTO(Notification entity);

  List<NotificationDTO> toDTOs(List<Notification> entities);
}
