import { call, put, takeLatest } from 'redux-saga/effects';
import { fetchNotifications as fetchNotificationsApi } from '@modules/notifications/_api';
import { notificationsSlice } from '@modules/notifications/_slices';

export function* handleFetchNotifications(
  action: ReturnType<typeof notificationsSlice.actions.fetchNotifications>,
): Generator<any, void, any> {
  const { isRead, page, size } = action.payload;

  try {
    const response = yield call(() =>
      fetchNotificationsApi({ isRead, page, size }),
    );
    const pageData = response.data;

    yield put(
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: pageData.content ?? [],
        total: pageData.totalElements ?? 0,
      }),
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load notifications.';

    yield put(notificationsSlice.actions.fetchNotificationsFailure(message));
  }
}

export function* notificationsSaga(): Generator<any, void, any> {
  yield takeLatest(
    notificationsSlice.actions.fetchNotifications.type,
    handleFetchNotifications,
  );
}
