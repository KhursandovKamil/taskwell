import { all, call, put, select, takeEvery } from 'redux-saga/effects';
import { fetchTasksByStatus, updateTaskStatus, fetchTaskById } from '@modules/tasks/board/_api';
import {
  loadColumnTasks,
  loadColumnTasksFailure,
  loadColumnTasksSuccess,
  loadColumnTasksNext,
  loadColumnTasksNextFailure,
  loadColumnTasksNextSuccess,
  moveTask,
  moveTaskFailure,
  moveTaskSuccess,
  cancelTask,
  cancelTaskFailure,
  cancelTaskSuccess,
  openTaskView,
  openTaskEdit,
  setViewTask,
  setEditTask,
  setViewTaskFailure,
  setEditTaskFailure,
} from '@modules/tasks/board/_slices';
import type { RootState } from '@store/store';
import type { TaskListDTO } from '@modules/tasks/board/_types';
import { TaskStatus } from '@modules/tasks/_types';
import { DEFAULT_PAGE_SIZE } from '@consts/pagination';

interface TasksPage {
  content: TaskListDTO[];
  totalElements: number;
}

export function* handleLoadColumnTasks(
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

export function* handleLoadColumnTasksNext(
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

export function* handleMoveTask(
  action: ReturnType<typeof moveTask>,
): Generator<any, void, any> {
  const { taskId, targetStatus } = action.payload;
  try {
    const dashboardState = yield select(
      (state: RootState) => state['@dashboard/columns'],
    );
    // The optimistic move (moveTask reducer) already removed the task from the
    // source column before the saga runs, so look it up in the target column
    // where it was optimistically placed.
    const task = dashboardState.columns[targetStatus]?.items.find(
      (t: TaskListDTO) => t.id === taskId,
    );
    if (!task) {
      throw new Error('Task not found in target column.');
    }

    // Persist the new status. checklistItems: null leaves existing items
    // untouched on the server (see TaskService.replaceChecklistItems).
    yield call(() =>
      updateTaskStatus(taskId, targetStatus, {
        name: task.name,
        description: task.description,
      }),
    );

    // Confirm the optimistic move and reconcile the target column.
    yield put(moveTaskSuccess());
    yield put(loadColumnTasks({ status: targetStatus, page: 1, size: DEFAULT_PAGE_SIZE }));
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to move task.';
    yield put(moveTaskFailure({ error: message }));
  }
}

export function* handleCancelTask(
  action: ReturnType<typeof cancelTask>,
): Generator<any, void, any> {
  const { taskId, status, task } = action.payload;
  try {
    // Persist the cancellation. checklistItems: null leaves existing items
    // untouched on the server (see TaskService.replaceChecklistItems).
    yield call(() =>
      updateTaskStatus(taskId, TaskStatus.CANCELLED, {
        name: task.name,
        description: task.description,
      }),
    );

    // Confirm the optimistic removal and reconcile the source column.
    yield put(cancelTaskSuccess());
    yield put(loadColumnTasks({ status, page: 1, size: DEFAULT_PAGE_SIZE }));
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to cancel task.';
    yield put(cancelTaskFailure({ error: message }));
  }
}

export function* handleOpenTaskView(
  action: ReturnType<typeof openTaskView>,
): Generator<any, void, any> {
  const id = action.payload;
  try {
    const response = yield call(() => fetchTaskById(id));
    yield put(setViewTask(response.data));
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load task details.';
    yield put(setViewTaskFailure({ taskId: id, error: message }));
  }
}

export function* handleOpenTaskEdit(
  action: ReturnType<typeof openTaskEdit>,
): Generator<any, void, any> {
  const id = action.payload;
  try {
    const response = yield call(() => fetchTaskById(id));
    yield put(setEditTask(response.data));
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load task details.';
    yield put(setEditTaskFailure({ taskId: id, error: message }));
  }
}

export function* dashboardSaga(): Generator<any, void, any> {
  yield all([
    takeEvery(loadColumnTasks.type, handleLoadColumnTasks),
    takeEvery(loadColumnTasksNext.type, handleLoadColumnTasksNext),
    takeEvery(moveTask.type, handleMoveTask),
    takeEvery(cancelTask.type, handleCancelTask),
    takeEvery(openTaskView.type, handleOpenTaskView),
    takeEvery(openTaskEdit.type, handleOpenTaskEdit),
  ]);
}
