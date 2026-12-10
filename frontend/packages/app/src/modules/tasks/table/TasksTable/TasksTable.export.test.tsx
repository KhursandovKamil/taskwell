import {
  render,
  screen,
  fireEvent,
  cleanup,
  act,
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { apiClient } from '@api/client';
import { createAppStore } from '@store/store';
import { TasksTable } from './TasksTable';

jest.mock('@api/client', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
  refreshClient: { post: jest.fn(() => Promise.resolve({ data: {} })) },
}));

const getMock = apiClient.get as jest.Mock;
const postMock = apiClient.post as jest.Mock;

const JOB_ID = '6f1c9a52-0000-4000-8000-000000000001';
const STATUS_URL = `/api/tasks/queue/${JOB_ID}`;
const FILE_URL = `/api/tasks/queue/${JOB_ID}/file`;
const FILE_NAME = 'taskwell-tasks-20261210-101500.csv';
const OBJECT_URL = 'blob:taskwell/export';

const file = new Blob(['id,status\n'], { type: 'text/csv' });
const savedFiles: { href: string; fileName: string }[] = [];

let jobStatuses: string[] = [];
let contentDisposition: string | undefined;
let fileError: Error | null = null;

const respondToGet = (url: string) => {
  if (url === STATUS_URL) {
    const status = jobStatuses.shift() ?? 'in_progress';

    return Promise.resolve({ data: { jobId: JOB_ID, status } });
  }

  if (url === FILE_URL) {
    return fileError
      ? Promise.reject(fileError)
      : Promise.resolve({
          data: file,
          headers: { 'content-disposition': contentDisposition },
        });
  }

  return Promise.resolve({ data: { content: [], totalElements: 0 } });
};

const requestsTo = (url: string) =>
  getMock.mock.calls.filter(([calledUrl]) => calledUrl === url);

const wait = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

const renderTable = async (store = createAppStore()) => {
  const view = render(
    <Provider store={store}>
      <TasksTable />
    </Provider>,
  );
  await wait(0);

  return { store, ...view };
};

const exportButton = () => screen.getByRole('button', { name: /export/i });

const openMenu = async () => {
  fireEvent.click(exportButton());
  await wait(0);
};

const startExport = async (option: 'All data' | 'Filtered data') => {
  await openMenu();
  fireEvent.click(screen.getByRole('button', { name: option }));
  await wait(0);
};

const expectRunning = () => {
  expect(exportButton()).toBeDisabled();
  expect(screen.getByRole('status')).toHaveClass('spinner-border-sm');
};

const expectIdle = () => {
  expect(exportButton()).toBeEnabled();
  expect(screen.queryByRole('status')).toBeNull();
};

describe('TasksTable export', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    localStorage.clear();
    savedFiles.length = 0;
    jobStatuses = [];
    fileError = null;
    contentDisposition = `attachment; filename="${FILE_NAME}"`;
    getMock.mockImplementation(respondToGet);
    postMock.mockResolvedValue({ data: { jobId: JOB_ID } });
    URL.createObjectURL = jest.fn(() => OBJECT_URL);
    URL.revokeObjectURL = jest.fn();
    jest
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        savedFiles.push({ href: this.href, fileName: this.download });
      });
  });

  afterEach(() => {
    cleanup();
    jest.clearAllTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('offers both choices from a design system dropdown with an export icon', async () => {
    await renderTable();

    expect(exportButton()).toHaveClass('dropdown-toggle');
    expect(exportButton().querySelector('.bi-download')).not.toBeNull();

    await openMenu();

    expect(screen.getByRole('button', { name: 'All data' })).toHaveClass(
      'dropdown-item',
    );
    expect(screen.getByRole('button', { name: 'Filtered data' })).toHaveClass(
      'dropdown-item',
    );
  });

  it('sends only the ALL mode for All data, whatever the filters are', async () => {
    await renderTable();
    fireEvent.change(screen.getByTestId('quick-filter-name'), {
      target: { value: 'report' },
    });

    await startExport('All data');

    expect(postMock).toHaveBeenCalledWith('/api/tasks/queue/export', {
      mode: 'ALL',
    });
  });

  it('sends the current filter values for Filtered data', async () => {
    localStorage.setItem(
      'taskwell:table-filters',
      JSON.stringify({ name: '', status: 'DONE', insertedOn: '2026-12-01' }),
    );
    await renderTable();
    fireEvent.change(screen.getByTestId('quick-filter-name'), {
      target: { value: 'report' },
    });

    await startExport('Filtered data');

    expect(postMock).toHaveBeenCalledWith('/api/tasks/queue/export', {
      mode: 'FILTERED',
      name: 'report',
      status: 'DONE',
      insertedOn: '2026-12-01',
    });
  });

  it('leaves unset filters out of a Filtered data export', async () => {
    await renderTable();

    await startExport('Filtered data');

    expect(JSON.parse(JSON.stringify(postMock.mock.calls[0][1]))).toEqual({
      mode: 'FILTERED',
    });
  });

  it('polls the status every 2 seconds while the control shows the spinner', async () => {
    await renderTable();

    await startExport('All data');
    expectRunning();

    await wait(1999);
    expect(requestsTo(STATUS_URL)).toHaveLength(0);

    await wait(1);
    expect(requestsTo(STATUS_URL)).toHaveLength(1);

    await wait(1999);
    expect(requestsTo(STATUS_URL)).toHaveLength(1);

    await wait(1);
    expect(requestsTo(STATUS_URL)).toHaveLength(2);
    expectRunning();
  });

  it('downloads the file through the API client under the server name and re-enables the control', async () => {
    jobStatuses = ['in_progress', 'done'];
    await renderTable();

    await startExport('All data');
    await wait(4000);

    expect(getMock).toHaveBeenCalledWith(FILE_URL, { responseType: 'blob' });
    expect(URL.createObjectURL).toHaveBeenCalledWith(file);
    expect(savedFiles).toEqual([{ href: OBJECT_URL, fileName: FILE_NAME }]);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(OBJECT_URL);
    expectIdle();

    await wait(4000);
    expect(requestsTo(STATUS_URL)).toHaveLength(2);
  });

  it.each([
    [
      'an encoded name',
      `attachment; filename="=?UTF-8?Q?x?="; filename*=UTF-8''my%20tasks.csv`,
      'my tasks.csv',
    ],
    ['an unquoted name', 'attachment; filename=tasks.csv', 'tasks.csv'],
    ['no header', undefined, JOB_ID],
  ])('names the saved file from %s', async (_case, header, fileName) => {
    jobStatuses = ['done'];
    contentDisposition = header;
    await renderTable();

    await startExport('All data');
    await wait(2000);

    expect(savedFiles).toEqual([{ href: OBJECT_URL, fileName }]);
  });

  it('allows another export after a successful one', async () => {
    jobStatuses = ['done', 'done'];
    await renderTable();

    await startExport('All data');
    await wait(2000);
    await startExport('All data');
    await wait(2000);

    expect(postMock).toHaveBeenCalledTimes(2);
    expect(savedFiles).toHaveLength(2);
    expectIdle();
  });

  it('finishes an export after the table is unmounted', async () => {
    jobStatuses = ['in_progress', 'done'];
    const { unmount } = await renderTable();

    await startExport('All data');
    unmount();
    await wait(4000);

    expect(savedFiles).toEqual([{ href: OBJECT_URL, fileName: FILE_NAME }]);
  });

  it('still shows the running export when the table is opened again', async () => {
    const { store, unmount } = await renderTable();

    await startExport('All data');
    unmount();
    await renderTable(store);

    expectRunning();

    jobStatuses = ['done'];
    await wait(2000);

    expectIdle();
  });

  it('stops polling and re-enables the control when the job fails', async () => {
    jobStatuses = ['failed'];
    await renderTable();

    await startExport('All data');
    await wait(2000);

    expectIdle();

    await wait(4000);
    expect(requestsTo(STATUS_URL)).toHaveLength(1);
    expect(requestsTo(FILE_URL)).toHaveLength(0);
    expect(savedFiles).toEqual([]);
  });

  it('re-enables the control when the export cannot be started', async () => {
    postMock.mockRejectedValue(new Error('503'));
    await renderTable();

    await startExport('All data');

    expectIdle();

    await wait(4000);
    expect(requestsTo(STATUS_URL)).toHaveLength(0);
  });

  it('re-enables the control when the status cannot be read', async () => {
    getMock.mockImplementation((url: string) =>
      url === STATUS_URL ? Promise.reject(new Error('404')) : respondToGet(url),
    );
    await renderTable();

    await startExport('All data');
    await wait(2000);

    expectIdle();
  });

  it('re-enables the control when the file cannot be fetched', async () => {
    jobStatuses = ['done'];
    fileError = new Error('404');
    await renderTable();

    await startExport('All data');
    await wait(2000);

    expectIdle();
    expect(savedFiles).toEqual([]);
  });
});
