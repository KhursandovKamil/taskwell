import { call, put, debounce } from 'redux-saga/effects';
import { fetchUnreadCount } from '@modules/notifications/_api';
import { notificationsSlice } from '@modules/notifications/_slices';

function* handleUnreadCount(): Generator<any, void, any> {
  try {
    const response = yield call(() => fetchUnreadCount());

    const count = response.data;

    console.log('handleUnreadCount', count);

    yield put(notificationsSlice.actions.setUnreadCount(count));
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to fetch unread notifications amount.';

    console.error(message);
  }
}

export function* unreadCountSaga(): Generator<any, void, any> {
  yield debounce(
    200,
    notificationsSlice.actions.fetchUnreadCount.type,
    handleUnreadCount,
  );
}
