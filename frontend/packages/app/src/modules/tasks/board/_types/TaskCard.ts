import type { TaskListDTO } from './tasks';
import { TaskStatus } from '../../_types';

export interface TaskCardProps {
  task: TaskListDTO;
  columnStatus: TaskStatus;
  onViewTask?(taskId: number): void;
  onEditTask?(taskId: number): void;
}
