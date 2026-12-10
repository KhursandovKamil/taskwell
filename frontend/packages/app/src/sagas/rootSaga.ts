import { all } from 'redux-saga/effects';
import { authSaga } from '@modules/auth/_sagas';
import { dashboardSaga } from '@modules/tasks/board/_sagas';
import {
  notificationsSaga,
  unreadCountSaga,
} from '@modules/notifications/_sagas';
import { tasksSaga } from '@modules/tasks/_sagas';
import { watchSetTheme } from '@modules/themes/_sagas';
import { watchWebSocket } from '@modules/websocket/_sagas';
import { queueSaga } from '@modules/queue/_sagas';

export function* rootSaga(): Generator<any, void, any> {
  yield all([
    authSaga(),
    dashboardSaga(),
    tasksSaga(),
    watchSetTheme(),
    notificationsSaga(),
    unreadCountSaga(),
    watchWebSocket(),
    queueSaga(),
  ]);
}
