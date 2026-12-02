import { all, call, put, select, takeEvery } from 'redux-saga/effects';
import { fetchTasksByStatus, updateTaskStatus, fetchTaskById } from '@modules/tasks/board/_api';
import { dashboardSlice } from '@modules/tasks/board/_slices';
import type { RootState } from '@store/store';
import type { TaskListDTO } from '@modules/tasks/board/_types';
import { TaskStatus } from '@modules/tasks/_types';
import { DEFAULT_PAGE_SIZE } from '@consts/pagination';

interface TasksPage {
  content: TaskListDTO[];
  totalElements: number;
}

export function* handleLoadColumnTasks(
  action: ReturnType<typeof dashboardSlice.actions.loadColumnTasks>,
): Generator<any, void, any> {
  const { status, page, size } = action.payload;
  try {
    const response = yield call(() => fetchTasksByStatus(status, page, size));
    const pageData = response.data as TasksPage;
    yield put(
      dashboardSlice.actions.loadColumnTasksSuccess({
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
      dashboardSlice.actions.loadColumnTasksFailure({ status, error: message }),
    );
  }
}

export function* handleLoadColumnTasksNext(
  action: ReturnType<typeof dashboardSlice.actions.loadColumnTasksNext>,
): Generator<any, void, any> {
  const { status, page, size } = action.payload;
  try {
    const response = yield call(() => fetchTasksByStatus(status, page, size));
    const pageData = response.data as TasksPage;
    yield put(
      dashboardSlice.actions.loadColumnTasksNextSuccess({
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
      dashboardSlice.actions.loadColumnTasksNextFailure({ status, error: message }),
    );
  }
}

export function* handleMoveTask(
  action: ReturnType<typeof dashboardSlice.actions.moveTask>,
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
    yield put(dashboardSlice.actions.moveTaskSuccess());
    yield put(
      dashboardSlice.actions.loadColumnTasks({
        status: targetStatus,
        page: 1,
        size: DEFAULT_PAGE_SIZE,
      }),
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to move task.';
    yield put(dashboardSlice.actions.moveTaskFailure({ error: message }));
  }
}

export function* handleCancelTask(
  action: ReturnType<typeof dashboardSlice.actions.cancelTask>,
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
    yield put(dashboardSlice.actions.cancelTaskSuccess());
    yield put(
      dashboardSlice.actions.loadColumnTasks({ status, page: 1, size: DEFAULT_PAGE_SIZE }),
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to cancel task.';
    yield put(dashboardSlice.actions.cancelTaskFailure({ error: message }));
  }
}

export function* handleOpenTaskView(
  action: ReturnType<typeof dashboardSlice.actions.openTaskView>,
): Generator<any, void, any> {
  const id = action.payload;
  try {
    const response = yield call(() => fetchTaskById(id));
    yield put(dashboardSlice.actions.setViewTask(response.data));
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load task details.';
    yield put(
      dashboardSlice.actions.setViewTaskFailure({ taskId: id, error: message }),
    );
  }
}

export function* handleOpenTaskEdit(
  action: ReturnType<typeof dashboardSlice.actions.openTaskEdit>,
): Generator<any, void, any> {
  const id = action.payload;
  try {
    const response = yield call(() => fetchTaskById(id));
    yield put(dashboardSlice.actions.setEditTask(response.data));
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load task details.';
    yield put(
      dashboardSlice.actions.setEditTaskFailure({ taskId: id, error: message }),
    );
  }
}

export function* dashboardSaga(): Generator<any, void, any> {
  yield all([
    takeEvery(dashboardSlice.actions.loadColumnTasks.type, handleLoadColumnTasks),
    takeEvery(
      dashboardSlice.actions.loadColumnTasksNext.type,
      handleLoadColumnTasksNext,
    ),
    takeEvery(dashboardSlice.actions.moveTask.type, handleMoveTask),
    takeEvery(dashboardSlice.actions.cancelTask.type, handleCancelTask),
    takeEvery(dashboardSlice.actions.openTaskView.type, handleOpenTaskView),
    takeEvery(dashboardSlice.actions.openTaskEdit.type, handleOpenTaskEdit),
  ]);
}
