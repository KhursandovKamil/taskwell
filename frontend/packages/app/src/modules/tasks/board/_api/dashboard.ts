import { apiClient } from '@api/client';
import type { TaskDTO } from '@modules/tasks/_types';
import type { TaskListDTO } from '@modules/tasks/board/_types';

interface TasksPage {
  content: TaskListDTO[];
  totalElements: number;
}

export function fetchTasksByStatus(status: string, page: number, size: number) {
  const searchParams = new URLSearchParams();

  searchParams.set('page', String(page - 1));
  searchParams.set('size', String(size));
  searchParams.set('status', status);

  return apiClient.get<TasksPage>('/api/tasks', { params: searchParams });
}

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

export function deleteTaskById(id: number) {
  return apiClient.delete(`/api/tasks/${id}`);
}

export function fetchTaskById(id: number) {
  return apiClient.get<TaskDTO>(`/api/tasks/${id}`);
}
