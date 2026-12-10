export type ExportMode = 'ALL' | 'FILTERED';

export interface TaskExportRequest {
  mode: ExportMode;
  name?: string;
  status?: string;
  insertedOn?: string;
}
