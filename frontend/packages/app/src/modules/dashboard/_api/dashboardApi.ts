import { apiClient } from '@api/client';
import type { TaskListDTO } from '@modules/dashboard/_types';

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
