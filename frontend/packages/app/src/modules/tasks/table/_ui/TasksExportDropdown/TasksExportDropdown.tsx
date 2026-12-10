import { useDispatch, useSelector } from 'react-redux';
import { Dropdown, Icon, Spinner } from '@taskwell/ui';
import { queueSlice } from '@modules/queue/_slices';
import { getJobKey } from '@modules/queue/_utils';
import { TASKS_EXPORT_JOB } from '@modules/tasks/table/_consts';
import type { ExportMode, TableFilters } from '@modules/tasks/table/_types';
import { buildExportRequest } from '@modules/tasks/table/_utils';

export interface TasksExportDropdownProps {
  filters: TableFilters;
}

export const TasksExportDropdown = ({ filters }: TasksExportDropdownProps) => {
  const dispatch = useDispatch();
  const running = useSelector(queueSlice.selectors.running);
  const exporting = Boolean(running[getJobKey(TASKS_EXPORT_JOB)]);

  const startExport = (mode: ExportMode) => {
    dispatch(
      queueSlice.actions.request({
        ...TASKS_EXPORT_JOB,
        body: buildExportRequest(mode, filters),
      }),
    );
  };

  return (
    <Dropdown align="end">
      <Dropdown.Toggle
        id="tasks-export"
        variant="outline"
        disabled={exporting}
        data-testid="export-tasks"
      >
        {exporting ? (
          <Spinner
            small
            className="mr-1"
          />
        ) : (
          <Icon
            name="download"
            size={13}
            className="mr-1"
          />
        )}
        Download
      </Dropdown.Toggle>

      <Dropdown.Menu>
        <Dropdown.Item onClick={() => startExport('ALL')}>
          All data
        </Dropdown.Item>
        <Dropdown.Item onClick={() => startExport('FILTERED')}>
          Filtered data
        </Dropdown.Item>
      </Dropdown.Menu>
    </Dropdown>
  );
};
