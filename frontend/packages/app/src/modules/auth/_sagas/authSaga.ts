import { all, call, put, takeEvery } from 'redux-saga/effects';
import { apiClient } from '@api/client';
import { clearAccessToken, setAccessToken } from '@modules/auth/_api/authToken';
import { authSlice } from '@modules/auth/_slices';
import type { LoginResponse } from '@modules/auth/_types';

export function* handleLogin(
  action: ReturnType<typeof authSlice.actions.loginRequest>,
): Generator<any, void, any> {
  const { email, password } = action.payload;

  try {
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

export function* handleLogout(): Generator<any, void, any> {
  try {
    yield call(() =>
      apiClient.post('/auth/logout', undefined, {
        withCredentials: true,
      }),
    );
  } catch {
  } finally {
    yield call(clearAccessToken);
    yield put(authSlice.actions.clearCredentials());
  }
}

export function* watchLogout(): Generator<any, void, any> {
  yield takeEvery(authSlice.actions.logout.type, handleLogout);
}

export function* authSaga(): Generator<any, void, any> {
  yield all([watchLogin(), watchLogout()]);
}
