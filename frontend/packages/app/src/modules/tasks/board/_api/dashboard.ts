import { apiClient } from '@api/client';
import type { TaskDTO } from '@modules/tasks/_types';
import type { TaskListDTO } from '@modules/tasks/board/_types';

interface TasksPage {
  content: TaskListDTO[];
  totalElements: number;
}

/**
 * Fetch a single page of tasks for a given status.
 *
 * Frontend pages are 1-based; the backend `Pageable` is 0-based, so
 * `page - 1` is sent to `GET /api/tasks`.
 */
export function fetchTasksByStatus(
  status: string,
  page: number,
  size: number,
) {
  const searchParams = new URLSearchParams();
  searchParams.set('page', String(page - 1));
  searchParams.set('size', String(size));
  searchParams.set('status', status);

  return apiClient.get<TasksPage>('/api/tasks', { params: searchParams });
}

/**
 * Persist a task's new status.
 *
 * The backend `TaskUpdateDTO` requires `name` and `description`, so they are
 * taken from the task being moved. `checklistItems` is sent as `null`, which
 * the service treats as "leave existing items untouched", so a drag-and-drop
 * status change never wipes a task's checklist items.
 */
export function updateTaskStatus(
  id: number,
  status: string,
  task: Pick<TaskListDTO, 'name' | 'description'>,
) {
  return apiClient.put(`/api/tasks/${id}`, {
    name: task.name,
    description: task.description,
    status,
    checklistItems: null,
  });
}

/**
 * Fetch a single task's full details (including checklist items) by id.
 * Checklist items are not part of `TaskListDTO`, so this endpoint is used
 * on demand when the task card hover popover or details popup needs them.
 */
export function fetchTaskById(id: number) {
  return apiClient.get<TaskDTO>(`/api/tasks/${id}`);
}
