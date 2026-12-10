package com.taskwell.task.service;

import com.taskwell.task.entity.ChecklistItem;
import com.taskwell.task.entity.Task;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;

final class TaskCsvWriter {

  private static final String HEADER =
      "id,status,name,description,checklistItems,account_id,assignee_id,inserted_on,updated_on";
  private static final String LINE_END = "\r\n";
  private static final String CHECKLIST_SEPARATOR = "; ";
  private static final String FORMULA_PREFIXES = "=+-@";

  private TaskCsvWriter() {}

  static String write(List<Task> tasks) {
    StringBuilder csv = new StringBuilder(HEADER).append(LINE_END);

    tasks.forEach(task -> csv.append(toRow(task)).append(LINE_END));

    return csv.toString();
  }

  private static String toRow(Task task) {
    return Stream.of(
            task.getId(),
            task.getStatus(),
            task.getName(),
            task.getDescription(),
            joinChecklistItems(task.getChecklistItems()),
            task.getAccountId(),
            task.getAssigneeId(),
            formatTimestamp(task.getInsertedOn()),
            formatTimestamp(task.getUpdatedOn()))
        .map(value -> toCell(Objects.toString(value, "")))
        .collect(Collectors.joining(","));
  }

  private static String formatTimestamp(LocalDateTime timestamp) {
    return DateTimeFormatter.ISO_LOCAL_DATE_TIME.format(timestamp);
  }

  private static String joinChecklistItems(List<ChecklistItem> items) {
    return items.stream()
        .sorted(Comparator.comparing(ChecklistItem::getId))
        .map(ChecklistItem::getTitle)
        .collect(Collectors.joining(CHECKLIST_SEPARATOR));
  }

  private static String toCell(String value) {
    String safe =
        !value.isEmpty() && FORMULA_PREFIXES.indexOf(value.charAt(0)) >= 0 ? "'" + value : value;

    if (safe.chars().noneMatch(c -> c == ',' || c == '"' || c == '\r' || c == '\n')) {
      return safe;
    }

    return "\"" + safe.replace("\"", "\"\"") + "\"";
  }
}
