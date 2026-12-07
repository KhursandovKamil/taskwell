export interface ChecklistItemDTO {
  id: number;
  title: string;
  isCompleted: boolean;
  insertedOn: string;
  updatedOn: string;
}

export interface TaskListDTO {
  id: number;
  name: string;
  description: string;
  status: string;
  insertedOn: string;
  updatedOn: string;
}

export interface TaskDTO {
  id: number;
  name: string;
  description: string;
  status: string;
  insertedOn: string;
  updatedOn: string;
  checklistItems: ChecklistItemDTO[];
}

export function toTaskListDTO(task: TaskDTO): TaskListDTO {
  return {
    id: task.id,
    name: task.name,
    description: task.description,
    status: task.status,
    insertedOn: task.insertedOn,
    updatedOn: task.updatedOn,
  };
}
