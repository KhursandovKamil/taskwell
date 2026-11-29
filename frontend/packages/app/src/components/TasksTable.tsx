import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { apiClient } from '../api';
import { Badge, Button, ContextMenu, InputText, Table } from '@ui';
import type { MenuItem } from '@ui';
import { fetchTasks } from '../_slices';
import type { RootState } from '../store';
import type { TaskDTO } from '../_types';
import type { TasksQueryParams } from '../_slices';

type SortField = 'name' | 'createdOn' | 'updatedOn' | 'status';
type SortDir = 'asc' | 'desc';

interface TableFilters {
  name: string;
  status: 'ALL' | 'TODO' | 'DONE';
  createdOn: string;
}

const DEFAULT_SIZE = 20;
const PAGE_SIZES: readonly number[] = [10, 20, 50, 100];
const STORAGE_KEY = 'taskwell:table-filters';
const VALID_SORT_FIELDS: readonly SortField[] = ['name', 'createdOn', 'updatedOn', 'status'];
const VALID_STATUSES: readonly TableFilters['status'][] = ['ALL', 'TODO', 'DONE'];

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

function statusLabel(status: string): string {
  switch (status) {
    case 'TODO':
      return 'To do';
    case 'DONE':
      return 'Done';
    default:
      return status;
  }
}

function statusVariant(status: string): 'primary' | 'success' | 'secondary' {
  switch (status) {
    case 'TODO':
      return 'primary';
    case 'DONE':
      return 'success';
    default:
      return 'secondary';
  }
}

/**
 * Molecule: tasks table with server-side pagination, sorting and filtering.
 *
 * - Pagination: default size 20, selector for 10/20/50/100.
 * - Sorting: by name, created on, updated on, status. Default sort puts
 *   uncompleted tasks first, then by name.
 * - Filtering: by name, status and created on; filters persist in
 *   localStorage.
 * - Pagination and sorting are synced to optional URL query params
 *   (?page=, ?size=, ?sort=).
 */
export const TasksTable = () => {
  const dispatch = useDispatch();
  const { items, total, loading, error } = useSelector((state: RootState) => state.tasks);

  const [page, setPage] = useState(1);
  const [size, setSize] = useState(DEFAULT_SIZE);
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [filters, setFilters] = useState<TableFilters>(initialFilters);
  const [contextMenu, setContextMenu] = useState<{
    open: boolean;
    x: number;
    y: number;
    task: TaskDTO | null;
  }>({ open: false, x: 0, y: 0, task: null });

  // Keeps the latest pagination/sorting state so debounced filter refetches
  // don't use stale values.
  const tableStateRef = useRef({ page, size, sortField, sortDir });
  useEffect(() => {
    tableStateRef.current = { page, size, sortField, sortDir };
  });

  // Skip the first pagination/filter effect run: the mount effect below
  // performs the initial fetch.
  const skipFirstEffect = useRef(true);

  // --- Mount: parse URL query params, load filters from localStorage,
  //     sync the URL and perform the initial fetch. ---
  useEffect(() => {
    const { page: p, size: s, sortField: f, sortDir: d } = readUrlParams();
    const filters = readFilters();
    setPage(p);
    setSize(s);
    setSortField(f);
    setSortDir(d);
    setFilters(filters);
    syncUrl(p, s, f, d);
    dispatch(fetchTasks(buildQueryParams(p, s, f, d, filters)));
    skipFirstEffect.current = false;
  }, [dispatch]);

  // --- URL stays in sync with pagination/sorting state. ---
  useEffect(() => {
    if (skipFirstEffect.current) return;
    syncUrl(page, size, sortField, sortDir);
    dispatch(fetchTasks(buildQueryParams(page, size, sortField, sortDir, filters)));
  }, [page, size, sortField, sortDir, dispatch]);

  // --- Filter changes are persisted to localStorage and refetched after a
  //     short delay (typing into the name filter shouldn't hit the API on
  //     every keystroke). ---
  useEffect(() => {
    if (skipFirstEffect.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
    } catch {
      // localStorage unavailable — filters won't persist.
    }
    const timer = setTimeout(() => {
      const { page: p, size: s, sortField: f, sortDir: d } = tableStateRef.current;
      dispatch(fetchTasks(buildQueryParams(p, s, f, d, filters)));
    }, 300);
    return () => clearTimeout(timer);
  }, [filters, dispatch]);

  // --- Back/forward navigation re-reads the URL and refetches. ---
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

  // --- If the current page became empty (e.g. after deleting the last
  //     task on a page), paginate back one page. ---
  useEffect(() => {
    if (!loading && page > 1 && items.length === 0 && total > 0) {
      setPage((prev) => prev - 1);
    }
  }, [loading, items.length, total, page]);

  const totalPages = Math.ceil(total / size) || 1;
  const startIndex = total === 0 ? 0 : (page - 1) * size + 1;
  const endIndex = Math.min(page * size, total);

  const handleFilterChange = useCallback(
    (key: keyof TableFilters, value: string) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const clearFilters = useCallback(() => {
    setFilters(initialFilters);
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

  const closeMenu = useCallback(() => {
    setContextMenu((prev) => ({ ...prev, open: false, task: null }));
  }, []);

  const handleRowContextMenu = useCallback(
    (event: React.MouseEvent, task: TaskDTO) => {
      event.preventDefault();
      setContextMenu({ open: true, x: event.clientX, y: event.clientY, task });
    },
    [],
  );

  const refetch = useCallback(() => {
    dispatch(fetchTasks(buildQueryParams(page, size, sortField, sortDir, filters)));
  }, [dispatch, page, size, sortField, sortDir, filters]);

  const handleMarkCompleted = useCallback(
    (task: TaskDTO) => {
      closeMenu();
      apiClient
        .put(`/api/tasks/${task.id}/completed`)
        .then(() => refetch())
        .catch((err) => {
          window.alert(err.message || 'Failed to mark the task as completed.');
        });
    },
    [closeMenu, refetch],
  );

  const handleDelete = useCallback(
    (task: TaskDTO) => {
      if (!window.confirm(`Delete task "${task.name}"?`)) return;
      closeMenu();
      apiClient
        .delete(`/api/tasks/${task.id}`)
        .then(() => refetch())
        .catch((err) => {
          window.alert(err.message || 'Failed to delete the task.');
        });
    },
    [closeMenu, refetch],
  );

  const handleView = useCallback((task: TaskDTO) => {
    closeMenu();
    window.alert(`View task "${task.name}" — task detail view is deferred to a later ticket.`);
  }, [closeMenu]);

  const handleEdit = useCallback((task: TaskDTO) => {
    closeMenu();
    window.alert(`Edit task "${task.name}" — task editing is deferred to a later ticket.`);
  }, [closeMenu]);

  const menuItems: MenuItem[] = useMemo(() => {
    const task = contextMenu.task;
    if (!task) return [];
    return [
      { text: 'Mark completed', onClick: () => handleMarkCompleted(task) },
      { text: 'View', onClick: () => handleView(task) },
      { text: 'Edit', onClick: () => handleEdit(task) },
      { text: '', divider: true },
      { text: 'Delete', onClick: () => handleDelete(task) },
    ];
  }, [contextMenu.task, handleMarkCompleted, handleView, handleEdit, handleDelete]);

  // Close the context menu on clicks outside of it.
  useEffect(() => {
    const onMousedown = () => {
      if (contextMenu.open) closeMenu();
    };
    window.addEventListener('mousedown', onMousedown);
    return () => window.removeEventListener('mousedown', onMousedown);
  }, [contextMenu.open, closeMenu]);

  const isSortedBy = (field: SortField) => sortField === field;

  return (
    <section aria-label="Tasks" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-gray-900">Tasks</h2>
        <div className="flex flex-col sm:flex-row gap-3" data-testid="filters">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Name</label>
            <InputText
              data-testid="filter-name"
              value={filters.name}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                handleFilterChange('name', event.target.value)
              }
              placeholder="Filter by name"
              className="w-full sm:w-64"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Status</label>
            <select
              data-testid="filter-status"
              value={filters.status}
              onChange={(event) =>
                handleFilterChange('status', event.target.value as TableFilters['status'])
              }
              className="border border-gray-300 rounded px-2 py-1 text-sm bg-white w-full sm:w-64"
            >
              <option value="ALL">All statuses</option>
              <option value="TODO">To do</option>
              <option value="DONE">Done</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-500">Created on</label>
            <input
              data-testid="filter-created-on"
              type="date"
              value={filters.createdOn}
              onChange={(event) => handleFilterChange('createdOn', event.target.value)}
              className="border border-gray-300 rounded px-2 py-1 text-sm bg-white w-full sm:w-64"
            />
          </div>
          <div className="flex flex-col sm:flex-col items-end justify-end gap-2">
            <Button variant="outline" size="sm" onClick={clearFilters} data-testid="clear-filters">
              Clear filters
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div
          data-testid="tasks-error"
          role="alert"
          className="rounded bg-red-50 border border-red-200 p-3 text-sm text-red-800"
        >
          {error}
          <Button
            variant="outline"
            size="sm"
            onClick={refetch}
            className="ml-3 text-red-700 hover:text-red-900"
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
            </tr>
          </thead>
          <tbody data-testid="tasks-table-body">
            {loading ? (
              <tr>
                <td colSpan={4} className="text-center text-gray-500 py-8">
                  Loading tasks…
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-center text-gray-500 py-8">
                  No tasks found
                </td>
              </tr>
            ) : (
              items.map((task) => (
                <tr
                  key={task.id}
                  data-testid={`task-row-${task.id}`}
                  onContextMenu={(event) => handleRowContextMenu(event, task)}
                >
                  <td className="font-medium">{task.name}</td>
                  <td>{formatDateTime(task.createdOn)}</td>
                  <td>{formatDateTime(task.updatedOn)}</td>
                  <td>
                    <Badge bg={statusVariant(task.status)}>
                      {statusLabel(task.status)}
                    </Badge>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3">
        <div className="text-sm text-gray-600">
          Showing <b>{startIndex}</b> to <b>{endIndex}</b> of <b>{total}</b> tasks
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            data-testid="prev-page"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Prev
          </Button>
          <select
            data-testid="page-size-select"
            value={size}
            onChange={handleSizeChange}
            className="border border-gray-300 rounded px-2 py-1 text-sm bg-white w-[90px]"
          >
            {PAGE_SIZES.map((optionSize) => (
              <option key={optionSize} value={optionSize}>
                {optionSize}
              </option>
            ))}
          </select>
          <span className="text-sm text-gray-600">page {page} of {totalPages}</span>
          <Button
            variant="outline"
            size="sm"
            data-testid="next-page"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      {contextMenu.open && contextMenu.task && (
        <ContextMenu
          items={menuItems}
          isOpen={contextMenu.open}
          onClose={closeMenu}
          x={contextMenu.x}
          y={contextMenu.y}
        />
      )}
    </section>
  );
};

TasksTable.displayName = 'TasksTable';
