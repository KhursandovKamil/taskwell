import { useDispatch, useSelector } from 'react-redux';
import { Button, Icon } from '@taskwell/ui';
import { queueSlice } from '@modules/queue/_slices';
import { getJobKey } from '@modules/queue/_utils';
import {
  EXPORT_ERROR_MESSAGE,
  TASKS_EXPORT_JOB,
} from '@modules/tasks/table/_consts';

export const TasksExportError = () => {
  const dispatch = useDispatch();
  const failed = useSelector(queueSlice.selectors.failed);

  if (!failed[getJobKey(TASKS_EXPORT_JOB)]) {
    return null;
  }

  return (
    <div
      data-testid="export-error"
      role="alert"
      className="flex items-center justify-between gap-3 rounded border border-[var(--ts-color-danger)]/50 bg-[var(--ts-color-danger)]/20 p-3 text-sm text-[var(--ts-color-danger)]"
    >
      {EXPORT_ERROR_MESSAGE}
      <Button
        variant="link"
        size="sm"
        aria-label="Dismiss"
        className="p-0 text-reset"
        onClick={() => dispatch(queueSlice.actions.dismiss(TASKS_EXPORT_JOB))}
      >
        <Icon name="x-lg" />
      </Button>
    </div>
  );
};
