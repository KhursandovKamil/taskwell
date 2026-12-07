package com.taskwell.task.service;

import com.taskwell.common.dto.TaskDTO;
import com.taskwell.common.dto.TaskListDTO;
import com.taskwell.task.dto.TaskCreateDTO;
import com.taskwell.task.dto.TaskUpdateDTO;
import com.taskwell.task.entity.Task;
import java.util.List;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

@Mapper(
    unmappedTargetPolicy = ReportingPolicy.IGNORE,
    componentModel = org.mapstruct.MappingConstants.ComponentModel.SPRING)
public interface TaskEntityMapper {

  @Mapping(target = "checklistItems", ignore = true)
  Task toEntity(TaskCreateDTO dto);

  TaskDTO toDTO(Task entity);

  TaskListDTO toListDTO(Task entity);

  List<TaskDTO> toDTOs(List<Task> entities);

  @Mapping(target = "checklistItems", ignore = true)
  @Mapping(target = "accountId", ignore = true)
  @Mapping(target = "assigneeId", ignore = true)
  void updateEntity(TaskUpdateDTO dto, @MappingTarget Task entity);
}
