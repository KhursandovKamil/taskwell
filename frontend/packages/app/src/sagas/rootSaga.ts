import { all } from 'redux-saga/effects';
import { tasksSaga } from '@modules/tasks/_sagas';
import { watchSetTheme } from '@modules/themes/_sagas';

export function* rootSaga(): Generator<any, void, any> {
  yield all([tasksSaga(), watchSetTheme()]);
}
