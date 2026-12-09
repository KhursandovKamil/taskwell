import { runSaga } from 'redux-saga';
import { takeEvery } from 'redux-saga/effects';
import {
  handleBootstrap,
  handleLogin,
  handleLogout,
  watchLogin,
  watchLogout,
} from './authSaga';
import { refreshAccessToken } from '@api/authInterceptors';
import { authSlice } from '@modules/auth/_slices';
import { apiClient, refreshClient } from '@api/client';
import { clearAccessToken, setAccessToken } from '@modules/auth/_api/authToken';
import type { AuthCredentials } from '@modules/auth/_types';

jest.mock('@api/client', () => ({
  apiClient: { post: jest.fn() },
  refreshClient: { post: jest.fn() },
}));

jest.mock('@api/authInterceptors', () => ({
  refreshAccessToken: jest.fn(),
}));

const refreshMock = refreshAccessToken as jest.Mock;

jest.mock('@modules/auth/_api/authToken', () => ({
  setAccessToken: jest.fn(),
  clearAccessToken: jest.fn(),
}));

const postMock = apiClient.post as jest.Mock;
const logoutPostMock = refreshClient.post as jest.Mock;
const setAccessTokenMock = setAccessToken as jest.Mock;
const clearAccessTokenMock = clearAccessToken as jest.Mock;

const dispatched: any[] = [];
const mockDispatch = (action: any) => {
  dispatched.push(action);
};
const mockGetState = () => ({});

const credentials: AuthCredentials = {
  user: {
    id: 'u-1',
    email: 'user@example.com',
    firstName: 'Jane',
    lastName: 'Doe',
    role: 'USER',
  },
  account: { id: 'acc-1' },
  role: 'USER',
};

beforeEach(() => {
  jest.clearAllMocks();
  dispatched.length = 0;
  postMock.mockReset();
  setAccessTokenMock.mockReset();
  clearAccessTokenMock.mockReset();
});

describe('handleLogin', () => {
  it('calls POST /auth/login with withCredentials, stores token, and dispatches loginSuccess', async () => {
    postMock.mockResolvedValue({
      data: { accessToken: 'access-token-123', ...credentials },
    });

    await runSaga(
      { dispatch: mockDispatch, getState: mockGetState },
      handleLogin,
      authSlice.actions.loginRequest({
        email: 'user@example.com',
        password: 'secret',
      }),
    ).toPromise();

    expect(postMock).toHaveBeenCalledTimes(1);
    expect(postMock).toHaveBeenCalledWith(
      '/auth/login',
      { email: 'user@example.com', password: 'secret' },
      { withCredentials: true },
    );
    expect(setAccessTokenMock).toHaveBeenCalledTimes(1);
    expect(setAccessTokenMock).toHaveBeenCalledWith('access-token-123');
    expect(dispatched).toContainEqual(
      expect.objectContaining({
        type: authSlice.actions.loginSuccess(credentials).type,
        payload: credentials,
      }),
    );
  });

  it('does not store token and dispatches loginFailure on API error', async () => {
    postMock.mockRejectedValue(new Error('Invalid credentials'));

    await runSaga(
      { dispatch: mockDispatch, getState: mockGetState },
      handleLogin,
      authSlice.actions.loginRequest({
        email: 'user@example.com',
        password: 'wrong',
      }),
    ).toPromise();

    expect(postMock).toHaveBeenCalledTimes(1);
    expect(setAccessTokenMock).not.toHaveBeenCalled();
    expect(dispatched).toContainEqual(
      expect.objectContaining({
        type: authSlice.actions.loginFailure('Invalid credentials').type,
        payload: 'Invalid credentials',
      }),
    );
  });
});

describe('handleLogout', () => {
  beforeEach(() => {
    logoutPostMock.mockReset();
  });

  it('clears token then calls POST /auth/logout on the interceptor-free client', async () => {
    logoutPostMock.mockResolvedValue({ status: 204 });

    await runSaga(
      { dispatch: mockDispatch, getState: mockGetState },
      handleLogout,
    ).toPromise();

    expect(postMock).not.toHaveBeenCalled();
    expect(logoutPostMock).toHaveBeenCalledTimes(1);
    expect(logoutPostMock).toHaveBeenCalledWith('/auth/logout', undefined, {
      withCredentials: true,
    });
    expect(clearAccessTokenMock).toHaveBeenCalledTimes(1);
    expect(clearAccessTokenMock.mock.invocationCallOrder[0]).toBeLessThan(
      logoutPostMock.mock.invocationCallOrder[0],
    );
  });

  it('keeps token cleared and does not throw when logout API fails', async () => {
    logoutPostMock.mockRejectedValue(new Error('401'));

    await expect(
      runSaga(
        { dispatch: mockDispatch, getState: mockGetState },
        handleLogout,
      ).toPromise(),
    ).resolves.toBeUndefined();

    expect(logoutPostMock).toHaveBeenCalledTimes(1);
    expect(clearAccessTokenMock).toHaveBeenCalledTimes(1);
    expect(setAccessTokenMock).not.toHaveBeenCalled();
  });
});

describe('watchLogin', () => {
  it('registers takeEvery for loginRequest', () => {
    const gen = watchLogin();
    const first = gen.next();
    expect(first.value).toEqual(
      takeEvery(authSlice.actions.loginRequest.type, handleLogin),
    );
  });
});

describe('watchLogout', () => {
  it('registers takeEvery for logout', () => {
    const gen = watchLogout();
    const first = gen.next();
    expect(first.value).toEqual(
      takeEvery(authSlice.actions.logout.type, handleLogout),
    );
  });
});

describe('handleBootstrap', () => {
  beforeEach(() => {
    dispatched.length = 0;
    refreshMock.mockReset();
  });

  it('dispatches sessionRestored when refresh yields a token', async () => {
    refreshMock.mockResolvedValue('new-token');

    await runSaga(
      { dispatch: mockDispatch, getState: mockGetState },
      handleBootstrap,
    ).toPromise();

    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(dispatched).toEqual([authSlice.actions.sessionRestored()]);
  });

  it('dispatches sessionMissing when refresh yields no token', async () => {
    refreshMock.mockResolvedValue(null);

    await runSaga(
      { dispatch: mockDispatch, getState: mockGetState },
      handleBootstrap,
    ).toPromise();

    expect(dispatched).toEqual([authSlice.actions.sessionMissing()]);
  });
});
