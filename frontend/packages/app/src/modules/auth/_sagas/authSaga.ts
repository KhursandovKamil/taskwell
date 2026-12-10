import type { Task } from 'redux-saga';
import {
  all,
  call,
  delay,
  fork,
  join,
  put,
  race,
  takeEvery,
} from 'redux-saga/effects';
import { apiClient, refreshClient } from '@api/client';
import { getPendingRefresh, refreshAccessToken } from '@api/authInterceptors';
import { clearAccessToken, setAccessToken } from '@modules/auth/_api/authToken';
import { LOGOUT_REFRESH_WAIT_MS } from '@modules/auth/_consts';
import { authSlice } from '@modules/auth/_slices';
import type { LoginResponse } from '@modules/auth/_types';

let revocation: Task | null = null;

export function* handleLogin(
  action: ReturnType<typeof authSlice.actions.loginRequest>,
): Generator<any, void, any> {
  const { email, password } = action.payload;

  try {
    if (revocation?.isRunning()) {
      yield race({
        revoked: join(revocation),
        timedOut: delay(LOGOUT_REFRESH_WAIT_MS),
      });
    }

    const response = yield call(() =>
      apiClient.post<LoginResponse>(
        '/auth/login',
        { email, password },
        { withCredentials: true },
      ),
    );

    const { accessToken, user, account, role } = response.data;

    yield call(setAccessToken, accessToken);
    yield put(authSlice.actions.loginSuccess({ user, account, role }));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Login failed.';

    yield put(authSlice.actions.loginFailure(message));
  }
}

export function* watchLogin(): Generator<any, void, any> {
  yield takeEvery(authSlice.actions.loginRequest.type, handleLogin);
}

const requestLogout = (): Promise<unknown> =>
  refreshClient
    .post('/auth/logout', undefined, { withCredentials: true })
    .catch(() => undefined);

function* revokeSession(
  pendingRefresh: Promise<unknown> | null,
): Generator<any, void, any> {
  if (pendingRefresh) {
    yield race({
      settled: call(() => pendingRefresh),
      timedOut: delay(LOGOUT_REFRESH_WAIT_MS),
    });
  }

  yield call(requestLogout);
}

export function* handleLogout(): Generator<any, void, any> {
  yield call(clearAccessToken);

  revocation = yield fork(revokeSession, getPendingRefresh());
}

export function* watchLogout(): Generator<any, void, any> {
  yield takeEvery(authSlice.actions.logout.type, handleLogout);
}

export function* handleBootstrap(): Generator<any, void, any> {
  const accessToken = yield call(refreshAccessToken, refreshClient);

  if (accessToken) {
    yield put(authSlice.actions.sessionRestored());
  } else {
    yield put(authSlice.actions.sessionMissing());
  }
}

export function* authSaga(): Generator<any, void, any> {
  yield all([watchLogin(), watchLogout(), handleBootstrap()]);
}
