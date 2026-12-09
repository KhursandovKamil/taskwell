import { authSlice, initialAuthState } from './authSlice';
import type { AuthCredentials, AuthState } from '@modules/auth/_types';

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

describe('authSlice', () => {
  describe('loginRequest', () => {
    it('sets loading true and clears error', () => {
      const state: AuthState = {
        ...initialAuthState,
        loading: false,
        error: 'Previous error',
      };

      const next = authSlice.reducer(
        state,
        authSlice.actions.loginRequest({
          email: 'user@example.com',
          password: 'secret',
        }),
      );

      expect(next.loading).toBe(true);
      expect(next.error).toBeNull();
    });
  });

  describe('loginSuccess', () => {
    it('stores user, account, role and marks authenticated', () => {
      const state: AuthState = {
        ...initialAuthState,
        loading: true,
      };

      const next = authSlice.reducer(
        state,
        authSlice.actions.loginSuccess(credentials),
      );

      expect(next.loading).toBe(false);
      expect(next.error).toBeNull();
      expect(next.user).toEqual(credentials.user);
      expect(next.account).toEqual(credentials.account);
      expect(next.role).toBe('USER');
      expect(next.isAuthenticated).toBe(true);
    });
  });

  describe('loginFailure', () => {
    it('sets error, clears loading, keeps unauthenticated', () => {
      const state: AuthState = {
        ...initialAuthState,
        loading: true,
      };

      const next = authSlice.reducer(
        state,
        authSlice.actions.loginFailure('Invalid credentials'),
      );

      expect(next.loading).toBe(false);
      expect(next.error).toBe('Invalid credentials');
      expect(next.isAuthenticated).toBe(false);
      expect(next.user).toBeNull();
    });
  });

  describe('logout', () => {
    it('clears all auth metadata', () => {
      const state: AuthState = {
        ...initialAuthState,
        ...credentials,
        loading: true,
        error: 'Some error',
        isAuthenticated: true,
      };

      const next = authSlice.reducer(state, authSlice.actions.logout());

      expect(next.user).toBeNull();
      expect(next.account).toBeNull();
      expect(next.role).toBeNull();
      expect(next.loading).toBe(false);
      expect(next.error).toBeNull();
      expect(next.isAuthenticated).toBe(false);
    });
  });

  describe('setCredentials', () => {
    it('stores credentials and marks authenticated', () => {
      const next = authSlice.reducer(
        initialAuthState,
        authSlice.actions.setCredentials(credentials),
      );

      expect(next.user).toEqual(credentials.user);
      expect(next.account).toEqual(credentials.account);
      expect(next.role).toBe('USER');
      expect(next.isAuthenticated).toBe(true);
      expect(next.error).toBeNull();
    });
  });

  describe('clearCredentials', () => {
    it('clears credentials', () => {
      const state: AuthState = {
        ...initialAuthState,
        ...credentials,
        isAuthenticated: true,
      };

      const next = authSlice.reducer(
        state,
        authSlice.actions.clearCredentials(),
      );

      expect(next.user).toBeNull();
      expect(next.account).toBeNull();
      expect(next.role).toBeNull();
      expect(next.isAuthenticated).toBe(false);
    });
  });

  describe('session bootstrap', () => {
    it('starts initializing and unauthenticated', () => {
      expect(initialAuthState.initializing).toBe(true);
      expect(initialAuthState.isAuthenticated).toBe(false);
    });

    it('sessionRestored authenticates and ends initializing', () => {
      const next = authSlice.reducer(
        initialAuthState,
        authSlice.actions.sessionRestored(),
      );
      expect(next.isAuthenticated).toBe(true);
      expect(next.initializing).toBe(false);
      expect(
        authSlice.selectors.selectIsInitializing({ [authSlice.name]: next }),
      ).toBe(false);
    });

    it('sessionMissing ends initializing without authenticating', () => {
      const next = authSlice.reducer(
        initialAuthState,
        authSlice.actions.sessionMissing(),
      );
      expect(next.isAuthenticated).toBe(false);
      expect(next.initializing).toBe(false);
    });
  });

  describe('selectors', () => {
    it('selects auth state fields', () => {
      const state: AuthState = {
        ...initialAuthState,
        ...credentials,
        loading: true,
        error: 'fail',
        isAuthenticated: true,
      };
      const rootState = { [authSlice.name]: state };

      expect(authSlice.selectors.selectUser(rootState)).toEqual(
        credentials.user,
      );
      expect(authSlice.selectors.selectAccount(rootState)).toEqual(
        credentials.account,
      );
      expect(authSlice.selectors.selectRole(rootState)).toBe('USER');
      expect(authSlice.selectors.selectAuthLoading(rootState)).toBe(true);
      expect(authSlice.selectors.selectAuthError(rootState)).toBe('fail');
      expect(authSlice.selectors.selectIsAuthenticated(rootState)).toBe(true);
    });
  });
});
