import { Button, DatePicker, Icon, InputText, Modal } from '@taskwell/ui';
import { TaskStatusesDropdown } from '@modules/tasks/_ui/TaskStatusesDropdown';
import type { TableFilters } from '@modules/tasks/table/_types';

export interface TasksTableFilterModalProps {
  show: boolean;
  draft: TableFilters;
  onHide: () => void;
  onDraftChange: (key: keyof TableFilters, value: string) => void;
  onClear: () => void;
  onApply: () => void;
}

export const TasksTableFilterModal = ({
  show,
  draft,
  onHide,
  onDraftChange,
  onClear,
  onApply,
}: TasksTableFilterModalProps) => (
  <Modal
    show={show}
    onHide={onHide}
  >
    <Modal.Header closeButton>
      <Modal.Title>
        <Icon
          name="sliders"
          size={13}
          className="mr-1"
          aria-hidden="true"
        />
        Filter tasks
      </Modal.Title>
    </Modal.Header>

    <Modal.Body className="space-y-4">
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-[var(--ts-color-text-muted)]">
          Name
        </label>
        <InputText
          data-testid="filter-name"
          value={draft.name}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
            onDraftChange('name', event.target.value)
          }
          placeholder="Filter by name"
          className="w-full h-9"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-[var(--ts-color-text-muted)]">
          Status
        </label>
        <TaskStatusesDropdown
          status={draft.status}
          onStatusChange={(status) => onDraftChange('status', status)}
          toggleTestId="filter-status"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-[var(--ts-color-text-muted)]">
          Created on
        </label>
        <DatePicker
          id="filter-created-on"
          data-testid="filter-created-on"
          value={draft.insertedOn}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
            onDraftChange('insertedOn', event.target.value)
          }
          className="w-full h-9"
        />
      </div>
    </Modal.Body>
    <Modal.Footer>
      <Button
        variant="outline"
        onClick={onClear}
        data-testid="clear-filters"
      >
        Clear filters
      </Button>
      <Button
        variant="primary"
        onClick={onApply}
        data-testid="apply-filters"
      >
        Apply
      </Button>
    </Modal.Footer>
  </Modal>
);
