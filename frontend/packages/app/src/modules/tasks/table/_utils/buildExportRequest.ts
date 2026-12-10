import { ALL_STATUS_FILTER } from '@modules/tasks/_types';
import type {
  ExportMode,
  TableFilters,
  TaskExportRequest,
} from '@modules/tasks/table/_types';

export function buildExportRequest(
  mode: ExportMode,
  filters: TableFilters,
): TaskExportRequest {
  if (mode === 'ALL') {
    return { mode };
  }

  return {
    mode,
    name: filters.name || undefined,
    status: filters.status === ALL_STATUS_FILTER ? undefined : filters.status,
    insertedOn: filters.insertedOn || undefined,
  };
}
