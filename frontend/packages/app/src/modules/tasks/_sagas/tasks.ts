import { call, put, takeEvery } from 'redux-saga/effects';
import { apiClient } from '@api/client';
import { tasksSlice } from '@modules/tasks/_slices';
import type { TaskDTO } from '@modules/tasks/_types';

interface TasksPage {
  content: TaskDTO[];
  totalElements: number;
}

function* handleFetchTasks(
  action: ReturnType<typeof tasksSlice.actions.fetchTasks>,
): Generator<any, void, any> {
  try {
    const { page, size, sort, name, status, createdOn } = action.payload;
    const sortParam = sort
      ? [sort]
      : // Default sort: uncompleted tasks first (TODO sorts before DONE),
        // then by name.
        ['status,asc', 'name,asc'];

    // `sort` is sent as repeated query params (`sort=status,asc&sort=name,asc`)
    // because Spring's `Pageable` resolver reads the `sort` parameter.
    // axios's default array serialization appends `[]` (`sort[]=...`), which
    // Spring would ignore, so the params are serialized manually here.
    const searchParams = new URLSearchParams();

    searchParams.set('page', String(page - 1));
    searchParams.set('size', String(size));
    sortParam.forEach((item) => searchParams.append('sort', item));

    if (name) searchParams.set('name', name);
    if (status) searchParams.set('status', status);
    if (createdOn) searchParams.set('createdOn', createdOn);

    const response = yield call(() =>
      apiClient.get<TasksPage>('/api/tasks', { params: searchParams }),
    );

    const pageData = response.data as TasksPage;

    yield put(
      tasksSlice.actions.fetchTasksSuccess({
        items: pageData.content ?? [],
        total: pageData.totalElements ?? 0,
      }),
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load tasks.';
    yield put(tasksSlice.actions.fetchTasksFailure(message));
  }
}

function* handleFetchTaskById(
  action: ReturnType<typeof tasksSlice.actions.fetchTaskById>,
): Generator<any, void, any> {
  const { id } = action.payload;
  try {
    const response = yield call(() => apiClient.get<TaskDTO>(`/api/tasks/${id}`));
    yield put(tasksSlice.actions.fetchTaskByIdSuccess(response.data));
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load task details.';
    yield put(tasksSlice.actions.fetchTaskByIdFailure(message));
  }
}

export function* tasksSaga(): Generator<any, void, any> {
  yield takeEvery(tasksSlice.actions.fetchTasks.type, handleFetchTasks);
  yield takeEvery(tasksSlice.actions.fetchTaskById.type, handleFetchTaskById);
}
