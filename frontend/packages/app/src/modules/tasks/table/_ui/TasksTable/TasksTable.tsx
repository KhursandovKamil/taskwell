import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { apiClient } from '@api/client';
import { Button, ContextMenu, DatePicker, Dropdown, Icon, InputText, Modal, Table } from '@taskwell/ui';
import { fetchTasks } from '@modules/tasks/_slices';
import type { RootState } from '@store/store';
import type { TaskDTO, TaskListDTO } from '@modules/tasks/_types';
import type { TasksQueryParams } from '@modules/tasks/_slices';
import { TaskPopup } from '@modules/tasks/details/_ui/TaskPopup';
import { StatusBadge } from '@modules/tasks/_ui/StatusBadge';

type SortField = 'name' | 'createdOn' | 'updatedOn' | 'status';
type SortDir = 'asc' | 'desc';

interface TableFilters {
  name: string;
  status: 'ALL' | 'TODO' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED';
  createdOn: string;
}

const DEFAULT_SIZE = 20;
const PAGE_SIZES: readonly number[] = [10, 20, 50, 100];
const STORAGE_KEY = 'taskwell:table-filters';
const VALID_SORT_FIELDS: readonly SortField[] = ['name', 'createdOn', 'updatedOn', 'status'];
const VALID_STATUSES: readonly TableFilters['status'][] = [
  'ALL',
  'TODO',
  'IN_PROGRESS',
  'DONE',
  'CANCELLED',
];

const initialFilters: TableFilters = { name: '', status: 'ALL', createdOn: '' };

function readUrlParams(): {
  page: number;
  size: number;
  sortField: SortField | null;
  sortDir: SortDir;
} {
  const params = new URLSearchParams(window.location.search);

  let page = Number(params.get('page') ?? '1');
  if (!Number.isFinite(page) || page < 1) page = 1;

  let size = Number(params.get('size') ?? String(DEFAULT_SIZE));
  if (!PAGE_SIZES.includes(size as typeof PAGE_SIZES[number])) size = DEFAULT_SIZE;

  let sortField: SortField | null = null;
  let sortDir: SortDir = 'asc';
  const rawSort = params.get('sort');
  if (rawSort) {
    const [field, dir] = rawSort.split(',');
    if (
      field != null &&
      VALID_SORT_FIELDS.includes(field as SortField) &&
      (dir === 'asc' || dir === 'desc')
    ) {
      sortField = field as SortField;
      sortDir = dir;
    }
  }

  return { page, size, sortField, sortDir };
}

function readFilters(): TableFilters {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialFilters;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return {
        name: typeof parsed.name === 'string' ? parsed.name : '',
        status: VALID_STATUSES.includes(parsed.status as TableFilters['status'])
          ? (parsed.status as TableFilters['status'])
          : 'ALL',
        createdOn: typeof parsed.createdOn === 'string' ? parsed.createdOn : '',
      };
    }
  } catch {
    // Corrupt localStorage — fall back to defaults.
  }
  return initialFilters;
}

function buildQueryParams(
  page: number,
  size: number,
  sortField: SortField | null,
  sortDir: SortDir,
  filters: TableFilters,
): TasksQueryParams {
  return {
    page,
    size,
    sort: sortField ? `${sortField},${sortDir}` : null,
    name: filters.name || null,
    status: filters.status === 'ALL' ? null : filters.status,
    createdOn: filters.createdOn || null,
  };
}

function syncUrl(page: number, size: number, sortField: SortField | null, sortDir: SortDir) {
  const searchParams = new URLSearchParams();
  if (page !== 1) searchParams.set('page', String(page));
  if (size !== DEFAULT_SIZE) searchParams.set('size', String(size));
  if (sortField) searchParams.set('sort', `${sortField},${sortDir}`);
  const query = searchParams.toString();
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${query ? `?${query}` : ''}`,
  );
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '-';
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export const TasksTable = () => {
  const dispatch = useDispatch();
  const { items, total, loading, error } = useSelector(
    (state: RootState) => state['@tasks/tasks'],
  );

  // Read the initial table state from the URL and localStorage during render
  // (lazy useState initializers). This avoids a mount effect that sets state
  // and triggers a second render — which was the root cause of the triple
  // request on page load. A single fetch effect below fires exactly once on
  // mount and once per user-driven change.
  const url = useMemo(readUrlParams, []);
  const [page, setPage] = useState(url.page);
  const [size, setSize] = useState(url.size);
  const [sortField, setSortField] = useState<SortField | null>(url.sortField);
  const [sortDir, setSortDir] = useState<SortDir>(url.sortDir);
  const [filters, setFilters] = useState<TableFilters>(readFilters);
  const [debouncedFilters, setDebouncedFilters] = useState<TableFilters>(filters);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<TableFilters>(initialFilters);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedFilters(filters), 300);
    return () => clearTimeout(timer);
  }, [filters]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
    } catch {
      // localStorage unavailable — filters won't persist.
    }
  }, [filters]);

  // Guard against StrictMode double-invoking the mount effect in dev,
  // which would cause a duplicate fetch (2 requests) on page reload.
  const prevDepsRef = useRef<ReturnType<typeof buildQueryParams> | null>(null);

  // Single source of truth for fetching: fires once on mount and once per
  // page/size/sort/debounced-filter change. Exactly one request per trigger.
  useEffect(() => {
    const params = buildQueryParams(page, size, sortField, sortDir, debouncedFilters);

    // Skip StrictMode duplicate mount invocation (identical params → duplicate request).
    if (
      prevDepsRef.current &&
      prevDepsRef.current.page === params.page &&
      prevDepsRef.current.size === params.size &&
      prevDepsRef.current.sort === params.sort &&
      prevDepsRef.current.name === params.name &&
      prevDepsRef.current.status === params.status &&
      prevDepsRef.current.createdOn === params.createdOn
    ) {
      return;
    }

    prevDepsRef.current = params;
    syncUrl(page, size, sortField, sortDir);
    dispatch(fetchTasks(params));
  }, [dispatch, page, size, sortField, sortDir, debouncedFilters]);

  useEffect(() => {
    const onPopState = () => {
      const { page: p, size: s, sortField: f, sortDir: d } = readUrlParams();
      setPage(p);
      setSize(s);
      setSortField(f);
      setSortDir(d);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // If the current page became empty (e.g. after deleting the last task on a
  // page), paginate back one page.
  useEffect(() => {
    if (!loading && page > 1 && items.length === 0 && total > 0) {
      setPage((prev) => prev - 1);
    }
  }, [loading, items.length, total, page]);

  const [viewOpen, setViewOpen] = useState(false);
  const [viewTaskId, setViewTaskId] = useState<number | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteTaskId, setDeleteTaskId] = useState<number | null>(null);
  const [contextMenuOpen, setContextMenuOpen] = useState(false);
  const [contextMenuX, setContextMenuX] = useState(0);
  const [contextMenuY, setContextMenuY] = useState(0);
  const [contextMenuTask, setContextMenuTask] = useState<TaskListDTO | null>(null);
  const [editTask, setEditTask] = useState<TaskDTO | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const { selectedTask, taskLoading, taskError } = useSelector(
    (state: RootState) => state['@tasks/tasks'],
  );

  const openTaskDetails = useCallback((task: TaskListDTO) => {
    setViewTaskId(task.id);
    setViewOpen(true);
  }, []);

  const closeTaskDetails = useCallback(() => {
    setViewOpen(false);
    setViewTaskId(null);
  }, []);

  const refetch = useCallback(() => {
    dispatch(fetchTasks(buildQueryParams(page, size, sortField, sortDir, debouncedFilters)));
  }, [dispatch, page, size, sortField, sortDir, debouncedFilters]);

  const handleToggleStatus = useCallback(
    (task: TaskListDTO) => {
      const nextStatus =
        task.status === 'TODO'
          ? 'IN_PROGRESS'
          : task.status === 'IN_PROGRESS'
            ? 'DONE'
            : 'TODO';
      apiClient
        .put(`/api/tasks/${task.id}`, {
          name: task.name,
          description: task.description,
          status: nextStatus,
        })
        .then(() => refetch())
        .catch((err) => {
          window.alert(err.message || 'Failed to change the task status.');
        });
    },
    [refetch],
  );

  const handleDelete = useCallback(
    (task: TaskListDTO) => {
      setDeleteTaskId(task.id);
      setDeleteConfirmOpen(true);
    },
    [],
  );

  const confirmDelete = useCallback(() => {
    if (deleteTaskId == null) return;
    apiClient
      .delete(`/api/tasks/${deleteTaskId}`)
      .then(() => {
        setDeleteConfirmOpen(false);
        setDeleteTaskId(null);
        refetch();
      })
      .catch((err) => {
        setDeleteConfirmOpen(false);
        setDeleteTaskId(null);
        window.alert(err.message || 'Failed to delete the task.');
      });
  }, [deleteTaskId, refetch]);

  const handleRowContextMenu = useCallback(
    (event: React.MouseEvent, task: TaskListDTO) => {
      event.preventDefault();
      setContextMenuX(event.clientX);
      setContextMenuY(event.clientY);
      setContextMenuTask(task);
      setContextMenuOpen(true);
    },
    [],
  );

  const handleCloseContextMenu = useCallback(() => {
    setContextMenuOpen(false);
    setContextMenuTask(null);
  }, []);

  const handleMarkCompleted = useCallback(() => {
    const task = contextMenuTask;
    if (task == null) return;
    apiClient
      .put(`/api/tasks/${task.id}`, {
        name: task.name,
        description: task.description,
        status: 'DONE',
      })
      .then(() => {
        handleCloseContextMenu();
        refetch();
      })
      .catch((err) => {
        handleCloseContextMenu();
        window.alert(err.message || 'Failed to mark the task as completed.');
      });
  }, [contextMenuTask, handleCloseContextMenu, refetch]);

  const handleReopen = useCallback(() => {
    const task = contextMenuTask;
    if (task == null) return;
    apiClient
      .put(`/api/tasks/${task.id}`, {
        name: task.name,
        description: task.description,
        status: 'TODO',
      })
      .then(() => {
        handleCloseContextMenu();
        refetch();
      })
      .catch((err) => {
        handleCloseContextMenu();
        window.alert(err.message || 'Failed to reopen the task.');
      });
  }, [contextMenuTask, handleCloseContextMenu, refetch]);

  const handleViewFromMenu = useCallback(() => {
    const task = contextMenuTask;
    if (task == null) return;
    handleCloseContextMenu();
    openTaskDetails(task);
  }, [contextMenuTask, handleCloseContextMenu, openTaskDetails]);

  const handleEdit = useCallback((task: TaskListDTO) => {
    setEditLoading(true);
    setEditError(null);
    apiClient
      .get<TaskDTO>(`/api/tasks/${task.id}`)
      .then((response) => {
        setEditTask(response.data);
        setEditLoading(false);
      })
      .catch((err) => {
        setEditError(err instanceof Error ? err.message : 'Failed to load task.');
        setEditLoading(false);
      });
  }, []);

  const handleEditFromMenu = useCallback(() => {
    const task = contextMenuTask;
    if (task == null) return;
    handleCloseContextMenu();
    handleEdit(task);
  }, [contextMenuTask, handleCloseContextMenu, handleEdit]);

  const handleDeleteFromMenu = useCallback(() => {
    const task = contextMenuTask;
    if (task == null) return;
    handleCloseContextMenu();
    handleDelete(task);
  }, [contextMenuTask, handleCloseContextMenu, handleDelete]);

  // Close the context menu when clicking anywhere outside it.
  useEffect(() => {
    const onMouseDown = (event: MouseEvent) => {
      if (contextMenuOpen && !event.target) return;
      const target = event.target as Node | null;
      if (target && document.body.contains(target)) {
        // The ContextMenu component closes itself on click; this listener
        // handles clicks outside the menu (e.g. on the table or header).
        const menu = document.querySelector('[role="menu"]');
        if (menu && !menu.contains(target)) {
          setContextMenuOpen(false);
          setContextMenuTask(null);
        }
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [contextMenuOpen]);

  const handleFilterChange = useCallback(
    (key: keyof TableFilters, value: string) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleDraftChange = useCallback(
    (key: keyof TableFilters, value: string) => {
      setDraftFilters((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const clearFilters = useCallback(() => {
    setDraftFilters(initialFilters);
  }, []);

  const handleSizeChange = useCallback(
    (event: React.ChangeEvent<HTMLSelectElement>) => {
      const nextSize = Number(event.target.value);
      if (PAGE_SIZES.includes(nextSize as typeof PAGE_SIZES[number])) {
        setSize(nextSize);
        setPage(1);
      }
    },
    [],
  );

  const handleSort = useCallback((field: SortField) => {
    if (sortField === field && sortDir === 'asc') {
      setSortDir('desc');
    } else if (sortField === field && sortDir === 'desc') {
      setSortField(null);
      setSortDir('asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  }, [sortField, sortDir]);

  const isSortedBy = (field: SortField) => sortField === field;

  const totalPages = Math.ceil(total / size) || 1;
  const startIndex = total === 0 ? 0 : (page - 1) * size + 1;
  const endIndex = Math.min(page * size, total);

  return (
    <section aria-label="Tasks" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-[var(--ts-color-text)]">Tasks</h2>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => {
              setDraftFilters(filters);
              setFilterModalOpen(true);
            }}
            data-testid="open-filter-modal"
          >
            <Icon name="sliders" size={13} className="mr-1" aria-hidden="true" />
            Advanced filter
          </Button>
        </div>
      </div>

      {/* Inline quick filters above the table (name + status only). Full
          filter modal (incl. created-on date) stays behind "Advanced filter". */}
      <div className="flex flex-col sm:flex-row items-center gap-3 border-b border-[var(--ts-color-border)] pb-2">
        <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
          <label className="text-xs font-medium text-[var(--ts-color-text-muted)] hidden sm:block">
            Name
          </label>
          <InputText
            data-testid="quick-filter-name"
            value={filters.name}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
              handleFilterChange('name', event.target.value)
            }
            placeholder="Filter by name"
            className="w-full sm:w-48 h-9"
          />
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
          <label className="text-xs font-medium text-[var(--ts-color-text-muted)] hidden sm:block">
            Status
          </label>
          <Dropdown>
            <Dropdown.Toggle
              as={Button}
              variant="outline"
              data-testid="quick-filter-status"
              className="w-full sm:w-auto"
            >
              <StatusBadge status={filters.status} />
            </Dropdown.Toggle>
            <Dropdown.Menu>
              <Dropdown.Item onClick={() => handleFilterChange('status', 'ALL')}>
                <StatusBadge status="ALL" />
              </Dropdown.Item>
              <Dropdown.Item onClick={() => handleFilterChange('status', 'TODO')}>
                <StatusBadge status="TODO" />
              </Dropdown.Item>
              <Dropdown.Item onClick={() => handleFilterChange('status', 'IN_PROGRESS')}>
                <StatusBadge status="IN_PROGRESS" />
              </Dropdown.Item>
              <Dropdown.Item onClick={() => handleFilterChange('status', 'DONE')}>
                <StatusBadge status="DONE" />
              </Dropdown.Item>
              <Dropdown.Item onClick={() => handleFilterChange('status', 'CANCELLED')}>
                <StatusBadge status="CANCELLED" />
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        </div>
      </div>

      <Modal show={filterModalOpen} onHide={() => setFilterModalOpen(false)}>
        <Modal.Header closeButton>
          <Modal.Title>
            <Icon name="sliders" size={13} className="mr-1" aria-hidden="true" />
            Filter tasks
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="space-y-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-[var(--ts-color-text-muted)]">Name</label>
            <InputText
              data-testid="filter-name"
              value={draftFilters.name}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                handleDraftChange('name', event.target.value)
              }
              placeholder="Filter by name"
              className="w-full h-9"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-[var(--ts-color-text-muted)]">Status</label>
            <Dropdown>
              <Dropdown.Toggle
                as={Button}
                variant="outline"
                data-testid="filter-status"
              >
                <StatusBadge status={draftFilters.status} />
              </Dropdown.Toggle>
              <Dropdown.Menu>
                <Dropdown.Item onClick={() => handleDraftChange('status', 'ALL')}>
                  <StatusBadge status="ALL" />
                </Dropdown.Item>
                <Dropdown.Item onClick={() => handleDraftChange('status', 'TODO')}>
                  <StatusBadge status="TODO" />
                </Dropdown.Item>
                <Dropdown.Item onClick={() => handleDraftChange('status', 'IN_PROGRESS')}>
                  <StatusBadge status="IN_PROGRESS" />
                </Dropdown.Item>
                <Dropdown.Item onClick={() => handleDraftChange('status', 'DONE')}>
                  <StatusBadge status="DONE" />
                </Dropdown.Item>
                <Dropdown.Item onClick={() => handleDraftChange('status', 'CANCELLED')}>
                  <StatusBadge status="CANCELLED" />
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-[var(--ts-color-text-muted)]">Created on</label>
            <DatePicker
              id="filter-created-on"
              data-testid="filter-created-on"
              value={draftFilters.createdOn}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                handleDraftChange('createdOn', event.target.value)
              }
              className="w-full h-9"
            />
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline" onClick={clearFilters} data-testid="clear-filters">
            Clear filters
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setFilters(draftFilters);
              setFilterModalOpen(false);
            }}
            data-testid="apply-filters"
          >
            Apply
          </Button>
        </Modal.Footer>
      </Modal>

      {error && (
        <div
          data-testid="tasks-error"
          role="alert"
          className="rounded border border-[var(--ts-color-danger)]/50 bg-[var(--ts-color-danger)]/20 p-3 text-sm text-[var(--ts-color-danger)]"
        >
          {error}
          {/* The Retry button must be danger-colored in every theme. react-bootstrap renders
              `btn btn-outline` and bootstrap-theme-overrides.css forces its color/border with
              `!important`, so plain tailwind utilities cannot win the cascade. Inline !important
              on theme variables is the reliable way to theme it. */}
          <Button
            variant="outline"
            size="sm"
            onClick={refetch}
            className="ml-3"
            style={{
              color: 'var(--ts-color-danger) !important',
              borderColor: 'var(--ts-color-danger) !important',
            }}
          >
            Retry
          </Button>
        </div>
      )}

      <div data-testid="tasks-table" className="overflow-x-auto">
        <Table striped bordered hover size="sm" className="w-full">
          <thead>
            <tr>
              <th
                data-testid="sort-header-name"
                onClick={() => handleSort('name')}
                className="cursor-pointer select-none"
              >
                Name{' '}
                {isSortedBy('name') ? (sortDir === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th
                data-testid="sort-header-created-on"
                onClick={() => handleSort('createdOn')}
                className="cursor-pointer select-none"
              >
                Created On{' '}
                {isSortedBy('createdOn') ? (sortDir === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th
                data-testid="sort-header-updated-on"
                onClick={() => handleSort('updatedOn')}
                className="cursor-pointer select-none"
              >
                Updated On{' '}
                {isSortedBy('updatedOn') ? (sortDir === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th
                data-testid="sort-header-status"
                onClick={() => handleSort('status')}
                className="cursor-pointer select-none"
              >
                Status{' '}
                {isSortedBy('status') ? (sortDir === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th className="text-center w-20">Actions</th>
            </tr>
          </thead>
          <tbody data-testid="tasks-table-body">
            {loading ? (
              <tr>
                <td colSpan={5} className="text-center text-[var(--ts-color-text-muted)] py-8">
                  Loading tasks…
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center text-[var(--ts-color-text-muted)] py-8">
                  No tasks found
                </td>
              </tr>
            ) : (
              items.map((task) => (
                <tr
                  key={task.id}
                  data-testid={`task-row-${task.id}`}
                  className="cursor-pointer"
                  onClick={() => openTaskDetails(task)}
                  onContextMenu={(event) => handleRowContextMenu(event, task)}
                >
                  <td className="font-medium">{task.name}</td>
                  <td>{formatDateTime(task.createdOn)}</td>
                  <td>{formatDateTime(task.updatedOn)}</td>
                  <td>
                    <StatusBadge status={task.status} />
                  </td>
                  <td
                    className="text-center"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <Dropdown>
                      <Dropdown.Toggle
                        variant="link"
                        size="sm"
                        className="p-1 text-[var(--ts-color-text-muted)]"
                        aria-label={`Actions for ${task.name}`}
                      >
                        <Icon name="three-dots-vertical" size={16} />
                      </Dropdown.Toggle>
                      <Dropdown.Menu>
                        <Dropdown.Item onClick={() => openTaskDetails(task)}>
                          <Icon name="search" size={13} className="mr-1" aria-hidden="true" />
                          View
                        </Dropdown.Item>
                        <Dropdown.Item
                          onClick={() => handleToggleStatus(task)}
                        >
                          {task.status === 'TODO' ? (
                            <>
                              <Icon name="check-lg" size={13} className="mr-1" aria-hidden="true" />
                              Mark done
                            </>
                          ) : (
                            <>
                              <Icon name="arrow-repeat" size={13} className="mr-1" aria-hidden="true" />
                              Reopen
                            </>
                          )}
                        </Dropdown.Item>
                        <Dropdown.Item onClick={() => handleEdit(task)}>
                          <Icon name="pencil" size={13} className="mr-1" aria-hidden="true" />
                          Edit
                        </Dropdown.Item>
                        <div role="separator" className="dropdown-divider" />
                        <Dropdown.Item onClick={() => handleDelete(task)}>
                          <Icon name="trash-fill" size={13} className="mr-1" aria-hidden="true" />
                          Delete
                        </Dropdown.Item>
                      </Dropdown.Menu>
                    </Dropdown>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3">
        <div className="text-sm text-[var(--ts-color-text-muted)]">
          Showing <b>{startIndex}</b> to <b>{endIndex}</b> of <b>{total}</b> tasks
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            data-testid="prev-page"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            <Icon name="chevron-left" size={13} className="mr-1" aria-hidden="true" />
            Prev
          </Button>
          <select
            data-testid="page-size-select"
            value={size}
            onChange={handleSizeChange}
            className="form-select w-[90px]"
          >
            {PAGE_SIZES.map((optionSize) => (
              <option key={optionSize} value={optionSize}>
                {optionSize}
              </option>
            ))}
          </select>
          <span className="text-sm text-[var(--ts-color-text-muted)]">page {page} of {totalPages}</span>
          <Button
            variant="outline"
            data-testid="next-page"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            Next
            <Icon name="chevron-right" size={13} className="ml-1" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <TaskPopup
        open={viewOpen}
        onClose={closeTaskDetails}
        mode="view"
        taskId={viewTaskId}
        task={selectedTask}
        loading={taskLoading}
        error={taskError}
        onRefetch={refetch}
      />

      <Modal show={deleteConfirmOpen} onHide={() => setDeleteConfirmOpen(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Delete task</Modal.Title>
        </Modal.Header>
        <Modal.Body>Are you sure you want to delete this task?</Modal.Body>
        <Modal.Footer>
          <Button variant="outline" onClick={() => setDeleteConfirmOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={confirmDelete} disabled={deleteTaskId == null}>
            Delete
          </Button>
        </Modal.Footer>
      </Modal>

      <TaskPopup
        open={editTask != null}
        onClose={() => {
          setEditTask(null);
          setEditLoading(false);
          setEditError(null);
        }}
        mode="edit"
        task={editTask ?? undefined}
        loading={editLoading}
        error={editError}
        onRefetch={refetch}
      />

      {contextMenuOpen && contextMenuTask != null && (
        <ContextMenu
          isOpen={contextMenuOpen}
          onClose={handleCloseContextMenu}
          x={contextMenuX}
          y={contextMenuY}
          items={[
            {
              text: contextMenuTask.status === 'DONE' ? 'Reopen' : 'Mark done',
              icon: contextMenuTask.status === 'DONE' ? 'arrow-repeat' : 'check-lg',
              onClick:
                contextMenuTask.status === 'DONE' ? handleReopen : handleMarkCompleted,
            },
            { text: 'View', icon: 'search', onClick: handleViewFromMenu },
            { text: 'Edit', icon: 'pencil', onClick: handleEditFromMenu },
            { text: '', divider: true },
            { text: 'Delete', icon: 'trash-fill', onClick: handleDeleteFromMenu },
          ]}
        />
      )}
    </section>
  );
};

TasksTable.displayName = 'TasksTable';
