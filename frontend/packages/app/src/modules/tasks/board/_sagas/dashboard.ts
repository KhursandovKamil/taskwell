import { all, call, put, select, takeEvery } from 'redux-saga/effects';
import {
  fetchTasksByStatus,
  updateTaskStatus,
  fetchTaskById,
} from '@modules/tasks/board/_api';
import { tasksDashboardSlice } from '@modules/tasks/board/_slices';
import type { TaskListDTO } from '@modules/tasks/board/_types';
import { TaskStatus } from '@modules/tasks/_types';
import { DEFAULT_PAGE_SIZE } from '@consts/pagination';

interface TasksPage {
  content: TaskListDTO[];
  totalElements: number;
}

export function* handleLoadColumnTasks(
  action: ReturnType<typeof tasksDashboardSlice.actions.loadColumnTasks>,
): Generator<any, void, any> {
  const { status, page, size } = action.payload;

  try {
    const response = yield call(() => fetchTasksByStatus(status, page, size));
    const pageData = response.data as TasksPage;

    yield put(
      tasksDashboardSlice.actions.loadColumnTasksSuccess({
        status,
        items: pageData.content ?? [],
        total: pageData.totalElements ?? 0,
        page,
      }),
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load column tasks.';

    yield put(
      tasksDashboardSlice.actions.loadColumnTasksFailure({
        status,
        error: message,
      }),
    );
  }
}

export function* handleLoadColumnTasksNext(
  action: ReturnType<typeof tasksDashboardSlice.actions.loadColumnTasksNext>,
): Generator<any, void, any> {
  const { status, page, size } = action.payload;

  try {
    const response = yield call(() => fetchTasksByStatus(status, page, size));
    const pageData = response.data as TasksPage;

    yield put(
      tasksDashboardSlice.actions.loadColumnTasksNextSuccess({
        status,
        items: pageData.content ?? [],
        total: pageData.totalElements ?? 0,
        page,
      }),
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load more tasks.';

    yield put(
      tasksDashboardSlice.actions.loadColumnTasksNextFailure({
        status,
        error: message,
      }),
    );
  }
}

export function* handleMoveTask(
  action: ReturnType<typeof tasksDashboardSlice.actions.moveTask>,
): Generator<any, void, any> {
  const { taskId, targetStatus } = action.payload;

  try {
    const columns = yield select(tasksDashboardSlice.selectors.columns);

    const task = columns[targetStatus]?.items.find(
      (t: TaskListDTO) => t.id === taskId,
    );

    if (!task) {
      throw new Error('Task not found in target column.');
    }

    yield call(() =>
      updateTaskStatus(taskId, targetStatus, {
        name: task.name,
        description: task.description,
      }),
    );

    yield put(tasksDashboardSlice.actions.moveTaskSuccess());
    yield put(
      tasksDashboardSlice.actions.loadColumnTasks({
        status: targetStatus,
        page: 1,
        size: DEFAULT_PAGE_SIZE,
      }),
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to move task.';
    yield put(tasksDashboardSlice.actions.moveTaskFailure({ error: message }));
  }
}

export function* handleCancelTask(
  action: ReturnType<typeof tasksDashboardSlice.actions.cancelTask>,
): Generator<any, void, any> {
  const { taskId, status, task } = action.payload;

  try {
    yield call(() =>
      updateTaskStatus(taskId, TaskStatus.CANCELLED, {
        name: task.name,
        description: task.description,
      }),
    );

    yield put(tasksDashboardSlice.actions.cancelTaskSuccess());
    yield put(
      tasksDashboardSlice.actions.loadColumnTasks({
        status,
        page: 1,
        size: DEFAULT_PAGE_SIZE,
      }),
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to cancel task.';

    yield put(
      tasksDashboardSlice.actions.cancelTaskFailure({ error: message }),
    );
  }
}

export function* handleOpenTaskView(
  action: ReturnType<typeof tasksDashboardSlice.actions.openTaskView>,
): Generator<any, void, any> {
  const id = action.payload;

  try {
    const response = yield call(() => fetchTaskById(id));

    yield put(tasksDashboardSlice.actions.setViewTask(response.data));
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load task details.';

    yield put(
      tasksDashboardSlice.actions.setViewTaskFailure({
        taskId: id,
        error: message,
      }),
    );
  }
}

export function* handleOpenTaskEdit(
  action: ReturnType<typeof tasksDashboardSlice.actions.openTaskEdit>,
): Generator<any, void, any> {
  const id = action.payload;

  try {
    const response = yield call(() => fetchTaskById(id));

    yield put(tasksDashboardSlice.actions.setEditTask(response.data));
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load task details.';

    yield put(
      tasksDashboardSlice.actions.setEditTaskFailure({
        taskId: id,
        error: message,
      }),
    );
  }
}

export function* dashboardSaga(): Generator<any, void, any> {
  yield all([
    takeEvery(
      tasksDashboardSlice.actions.loadColumnTasks.type,
      handleLoadColumnTasks,
    ),
    takeEvery(
      tasksDashboardSlice.actions.loadColumnTasksNext.type,
      handleLoadColumnTasksNext,
    ),
    takeEvery(tasksDashboardSlice.actions.moveTask.type, handleMoveTask),
    takeEvery(tasksDashboardSlice.actions.cancelTask.type, handleCancelTask),
    takeEvery(
      tasksDashboardSlice.actions.openTaskView.type,
      handleOpenTaskView,
    ),
    takeEvery(
      tasksDashboardSlice.actions.openTaskEdit.type,
      handleOpenTaskEdit,
    ),
  ]);
}
