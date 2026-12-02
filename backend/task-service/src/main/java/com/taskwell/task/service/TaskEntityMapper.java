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

    /**
     * Updates scalar task fields only. Checklist items are replaced explicitly
     * by {@link TaskService#update} so the service owns add/remove semantics;
     * ignoring the target here avoids a List<String> -> List<ChecklistItem>
     * type mismatch in the generated mapper.
     */
    @Mapping(target = "checklistItems", ignore = true)
    void updateEntity(TaskUpdateDTO dto, @MappingTarget Task entity);
}
