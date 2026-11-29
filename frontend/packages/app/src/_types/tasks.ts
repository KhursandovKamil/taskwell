export interface ChecklistItemDTO {
  id: number;
  title: string;
  isCompleted: boolean;
  createdOn: string;
  updatedOn: string;
}

/**
 * Lightweight task representation returned by the list endpoint.
 *
 * Intentionally excludes `description` and `checklistItems`: the list view
 * shows only name, status and created/updated dates. The list endpoint must
 * not transfer checklist items (that would be an N+1 problem). Checklist
 * items are fetched exclusively through `GET /api/tasks/{id}` when the task
 * details popup is opened.
 */
export interface TaskListDTO {
  id: number;
  name: string;
  description: string;
  status: string;
  createdOn: string;
  updatedOn: string;
}

export interface TaskDTO {
  id: number;
  name: string;
  description: string;
  status: string;
  createdOn: string;
  updatedOn: string;
  checklistItems: ChecklistItemDTO[];
}

export function toTaskListDTO(task: TaskDTO): TaskListDTO {
  return {
    id: task.id,
    name: task.name,
    description: task.description,
    status: task.status,
    createdOn: task.createdOn,
    updatedOn: task.updatedOn,
  };
}
