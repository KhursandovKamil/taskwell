/**
 * Frontend mirror of the backend task DTOs (task-service module, ticket 04).
 * Kept in the application layer so the tasks slice and the create-task form
 * can reference a shared task shape without importing backend code.
 */
export interface ChecklistItemDTO {
  id: number;
  title: string;
  isCompleted: boolean;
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
