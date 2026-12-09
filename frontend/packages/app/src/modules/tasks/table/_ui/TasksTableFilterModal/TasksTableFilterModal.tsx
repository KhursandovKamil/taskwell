import {
  Button,
  DatePicker,
  Dropdown,
  Icon,
  InputText,
  Modal,
} from '@taskwell/ui';
import { TaskStatus, ALL_STATUS_FILTER } from '@modules/tasks/_types';
import { StatusBadge } from '@modules/tasks/_ui/StatusBadge';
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
        <Dropdown>
          <Dropdown.Toggle
            as={Button}
            variant="outline"
            data-testid="filter-status"
          >
            <StatusBadge status={draft.status} />
          </Dropdown.Toggle>
          <Dropdown.Menu>
            <Dropdown.Item
              onClick={() => onDraftChange('status', ALL_STATUS_FILTER)}
            >
              <StatusBadge status={ALL_STATUS_FILTER} />
            </Dropdown.Item>
            <Dropdown.Item
              onClick={() => onDraftChange('status', TaskStatus.TODO)}
            >
              <StatusBadge status={TaskStatus.TODO} />
            </Dropdown.Item>
            <Dropdown.Item
              onClick={() => onDraftChange('status', TaskStatus.IN_PROGRESS)}
            >
              <StatusBadge status={TaskStatus.IN_PROGRESS} />
            </Dropdown.Item>
            <Dropdown.Item
              onClick={() => onDraftChange('status', TaskStatus.DONE)}
            >
              <StatusBadge status={TaskStatus.DONE} />
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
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
