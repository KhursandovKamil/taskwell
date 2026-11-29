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
