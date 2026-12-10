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

const ERROR_MESSAGE = 'Some error occurred, please try again later';

const file = new Blob(['id,status\n'], { type: 'text/csv' });
const savedFiles: { href: string; fileName: string }[] = [];

let jobStatuses: string[] = [];
let contentDisposition: string | undefined;
let fileError: Error | null = null;
let pollError: Error | null = null;
let startedAt = 0;
let pollTimes: number[] = [];

const respondToGet = (url: string) => {
  if (url === STATUS_URL) {
    pollTimes.push(Date.now() - startedAt);

    if (pollError) {
      return Promise.reject(pollError);
    }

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
  startedAt = Date.now();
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

const expectFailed = () => {
  expectIdle();
  expect(screen.getByRole('alert')).toHaveTextContent(ERROR_MESSAGE);
};

const expectNoError = () => {
  expect(screen.queryByText(ERROR_MESSAGE)).toBeNull();
};

const failPolls = (count: number) => {
  for (let poll = 0; poll < count; poll += 1) {
    getMock.mockImplementationOnce((url: string) => {
      pollTimes.push(Date.now() - startedAt);

      return Promise.reject(new Error(`500 ${url}`));
    });
  }
};

describe('TasksTable export', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    localStorage.clear();
    savedFiles.length = 0;
    jobStatuses = [];
    fileError = null;
    pollError = null;
    pollTimes = [];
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

    expect(postMock).toHaveBeenCalledWith(
      '/api/tasks/queue/export',
      { mode: 'ALL' },
      { signal: expect.any(AbortSignal) },
    );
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

    expect(postMock).toHaveBeenCalledWith(
      '/api/tasks/queue/export',
      {
        mode: 'FILTERED',
        name: 'report',
        status: 'DONE',
        insertedOn: '2026-12-01',
      },
      { signal: expect.any(AbortSignal) },
    );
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

    expect(getMock).toHaveBeenCalledWith(FILE_URL, {
      responseType: 'blob',
      signal: expect.any(AbortSignal),
    });
    expect(URL.createObjectURL).toHaveBeenCalledWith(file);
    expect(savedFiles).toEqual([{ href: OBJECT_URL, fileName: FILE_NAME }]);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(OBJECT_URL);
    expectIdle();
    expectNoError();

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

  it('shows the message and stops polling when the job fails', async () => {
    jobStatuses = ['failed'];
    await renderTable();

    await startExport('All data');
    expectNoError();
    await wait(2000);

    expectFailed();

    await wait(4000);
    expect(requestsTo(STATUS_URL)).toHaveLength(1);
    expect(requestsTo(FILE_URL)).toHaveLength(0);
    expect(savedFiles).toEqual([]);
  });

  it.each([
    ['the system is too busy', { response: { status: 503 } }],
    ['the request is rejected', new Error('Network Error')],
  ])(
    'shows the message and does not poll when %s at the start',
    async (_case, rejection) => {
      postMock.mockRejectedValue(rejection);
      await renderTable();

      await startExport('All data');

      expectFailed();

      await wait(4000);
      expect(requestsTo(STATUS_URL)).toHaveLength(0);
    },
  );

  it('shows the message without retrying when the file cannot be fetched', async () => {
    jobStatuses = ['done'];
    fileError = new Error('404');
    await renderTable();

    await startExport('All data');
    await wait(2000);

    expectFailed();
    expect(savedFiles).toEqual([]);

    await wait(60000);
    expect(requestsTo(FILE_URL)).toHaveLength(1);
  });

  it('keeps the export running and the interval at 2 seconds through 2 failed polls', async () => {
    jobStatuses = ['done'];
    await renderTable();
    await startExport('All data');
    failPolls(2);

    await wait(4000);
    expectRunning();
    expectNoError();

    await wait(2000);

    expect(pollTimes).toEqual([2000, 4000, 6000]);
    expect(savedFiles).toHaveLength(1);
    expectIdle();
    expectNoError();
  });

  it('backs off to 4 and then 8 seconds after 3 consecutive failed polls', async () => {
    pollError = new Error('500');
    await renderTable();

    await startExport('All data');
    await wait(34000);

    expect(pollTimes).toEqual([2000, 4000, 6000, 10000, 18000, 26000, 34000]);
    expectRunning();
    expectNoError();
  });

  it('returns to 2 seconds after a successful poll and counts failures afresh', async () => {
    jobStatuses = ['in_progress'];
    await renderTable();
    await startExport('All data');
    failPolls(3);

    await wait(10000);
    expect(pollTimes).toEqual([2000, 4000, 6000, 10000]);

    await wait(2000);
    expect(pollTimes).toHaveLength(5);

    pollError = new Error('500');
    await wait(10000);

    expect(pollTimes.slice(4)).toEqual([12000, 14000, 16000, 18000, 22000]);
    expectRunning();
  });

  it.each([
    ['the job stays in progress', null],
    ['every poll fails', new Error('404')],
  ])(
    'gives up 10 minutes after the start when %s',
    async (_case, rejection) => {
      pollError = rejection;
      await renderTable();

      await startExport('All data');
      await wait(10 * 60 * 1000 - 1);

      expectRunning();
      expectNoError();

      await wait(1);

      expectFailed();

      const polls = requestsTo(STATUS_URL).length;
      await wait(60000);
      expect(requestsTo(STATUS_URL)).toHaveLength(polls);
      expect(savedFiles).toEqual([]);
    },
  );

  it.each([
    ['start', () => postMock.mockReturnValue(new Promise(() => {}))],
    [
      'status',
      () =>
        getMock.mockImplementation((url: string) =>
          url === STATUS_URL ? new Promise(() => {}) : respondToGet(url),
        ),
    ],
  ])('gives up when the %s request never answers', async (_case, hang) => {
    hang();
    await renderTable();

    await startExport('All data');
    await wait(10 * 60 * 1000);

    expectFailed();
  });

  it('does not save a file that arrives after the flow has given up', async () => {
    let deliverFile = () => {};
    getMock.mockImplementation((url: string) =>
      url === FILE_URL
        ? new Promise((resolve) => {
            deliverFile = () => resolve({ data: file, headers: {} });
          })
        : respondToGet(url),
    );
    jobStatuses = ['done'];
    await renderTable();

    await startExport('All data');
    await wait(10 * 60 * 1000);
    deliverFile();
    await wait(0);

    expectFailed();
    expect(savedFiles).toEqual([]);
  });

  it('removes the message when it is dismissed', async () => {
    postMock.mockRejectedValue(new Error('503'));
    await renderTable();
    await startExport('All data');

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    await wait(0);

    expectNoError();
    expectIdle();
  });

  it('clears the message and exports successfully when tried again', async () => {
    postMock.mockRejectedValueOnce(new Error('503'));
    jobStatuses = ['done'];
    await renderTable();
    await startExport('All data');
    expectFailed();

    await startExport('All data');

    expectNoError();
    expectRunning();

    await wait(2000);

    expect(savedFiles).toHaveLength(1);
    expectIdle();
    expectNoError();
  });

  it('shows the message when the export failed while the table was closed', async () => {
    jobStatuses = ['failed'];
    const { store, unmount } = await renderTable();

    await startExport('All data');
    unmount();
    await wait(2000);
    await renderTable(store);

    expectFailed();
  });
});
