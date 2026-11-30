import { all, call, put, takeEvery } from 'redux-saga/effects';
import { fetchTasksByStatus } from '@modules/dashboard/_api';
import {
  loadColumnTasks,
  loadColumnTasksFailure,
  loadColumnTasksSuccess,
  loadColumnTasksNext,
  loadColumnTasksNextFailure,
  loadColumnTasksNextSuccess,
} from '@modules/dashboard/_slices';
import type { TaskListDTO } from '@modules/dashboard/_types';

interface TasksPage {
  content: TaskListDTO[];
  totalElements: number;
}

function* handleLoadColumnTasks(
  action: ReturnType<typeof loadColumnTasks>,
): Generator<any, void, any> {
  const { status, page, size } = action.payload;
  try {
    const response = yield call(() => fetchTasksByStatus(status, page, size));
    const pageData = response.data as TasksPage;
    yield put(
      loadColumnTasksSuccess({
        status,
        items: pageData.content ?? [],
        total: pageData.totalElements ?? 0,
        page,
      }),
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load column tasks.';
    yield put(loadColumnTasksFailure({ status, error: message }));
  }
}

function* handleLoadColumnTasksNext(
  action: ReturnType<typeof loadColumnTasksNext>,
): Generator<any, void, any> {
  const { status, page, size } = action.payload;
  try {
    const response = yield call(() => fetchTasksByStatus(status, page, size));
    const pageData = response.data as TasksPage;
    yield put(
      loadColumnTasksNextSuccess({
        status,
        items: pageData.content ?? [],
        total: pageData.totalElements ?? 0,
        page,
      }),
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load more tasks.';
    yield put(loadColumnTasksNextFailure({ status, error: message }));
  }
}

export function* dashboardSaga(): Generator<any, void, any> {
  yield all([
    takeEvery(loadColumnTasks.type, handleLoadColumnTasks),
    takeEvery(loadColumnTasksNext.type, handleLoadColumnTasksNext),
  ]);
}
