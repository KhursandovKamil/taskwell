package com.taskwell.task.service;

import com.taskwell.task.entity.Task;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;

final class TaskCsvWriter {

  private static final String HEADER =
      "id,status,name,description,checklistItems,account_id,assignee_id,inserted_on,updated_on";
  private static final String LINE_END = "\r\n";
  private static final String CHECKLIST_SEPARATOR = "; ";
  private static final String FORMULA_PREFIXES = "=+-@";

  private final StringBuilder csv = new StringBuilder(HEADER).append(LINE_END);

  private int rowCount;

  void append(List<Task> tasks, Map<Long, List<String>> checklistTitlesByTaskId) {
    tasks.forEach(task ->
        csv.append(toRow(task, checklistTitlesByTaskId.getOrDefault(task.getId(), List.of())))
            .append(LINE_END));
    rowCount += tasks.size();
  }

  int rowCount() {
    return rowCount;
  }

  String content() {
    return csv.toString();
  }

  private static String toRow(Task task, List<String> checklistTitles) {
    return Stream.of(
            task.getId(),
            task.getStatus(),
            task.getName(),
            task.getDescription(),
            String.join(CHECKLIST_SEPARATOR, checklistTitles),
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

  private static String toCell(String value) {
    String safe =
        !value.isEmpty() && FORMULA_PREFIXES.indexOf(value.charAt(0)) >= 0 ? "'" + value : value;

    if (safe.chars().noneMatch(c -> c == ',' || c == '"' || c == '\r' || c == '\n')) {
      return safe;
    }

    return "\"" + safe.replace("\"", "\"\"") + "\"";
  }
}
