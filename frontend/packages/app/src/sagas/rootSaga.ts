import { all } from 'redux-saga/effects';
import { tasksSaga } from './tasksSaga';

/**
 * Root saga. Feature sagas are wired here; ticket 06 adds the tasks saga.
 */
export function* rootSaga() {
  yield all([tasksSaga()]);
}
