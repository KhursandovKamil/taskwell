package com.taskwell.task.controller;

import com.taskwell.common.dto.TaskDTO;
import com.taskwell.common.dto.TaskListDTO;
import com.taskwell.task.dto.TaskCreateDTO;
import com.taskwell.task.dto.TaskUpdateDTO;
import com.taskwell.task.kafka.EmitsTaskEvent;
import com.taskwell.task.kafka.TaskEventType;
import com.taskwell.task.service.TaskService;
import jakarta.validation.Valid;
import java.net.URI;
import java.time.LocalDate;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public Page<TaskListDTO> findAll(
            @PageableDefault(size = 20) Pageable pageable,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
                    LocalDate createdOn) {
        return taskService.findTasks(name, status, createdOn, pageable);
    }

    @PostMapping
    @EmitsTaskEvent(TaskEventType.CREATED)
    public ResponseEntity<TaskDTO> create(@Valid @RequestBody TaskCreateDTO createDTO) {
        TaskDTO created = taskService.createTask(createDTO);

        return ResponseEntity.created(URI.create("/api/tasks/" + created.id())).body(created);
    }

    @GetMapping("/{id}")
    public ResponseEntity<TaskDTO> findById(@PathVariable Long id) {
        return taskService
                .findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    @EmitsTaskEvent(TaskEventType.UPDATED)
    public ResponseEntity<TaskDTO> update(
            @PathVariable Long id, @Valid @RequestBody TaskUpdateDTO updateDTO) {
        return taskService
                .update(id, updateDTO)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    @EmitsTaskEvent(TaskEventType.DELETED)
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        return taskService.delete(id)
                ? ResponseEntity.noContent().<Void>build()
                : ResponseEntity.notFound().build();
    }
}
