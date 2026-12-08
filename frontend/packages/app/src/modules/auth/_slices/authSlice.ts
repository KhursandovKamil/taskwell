import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type {
  AuthCredentials,
  AuthState,
  LoginPayload,
  Role,
} from '@modules/auth/_types';

export const initialAuthState: AuthState = {
  user: null,
  account: null,
  role: null,
  loading: false,
  error: null,
  isAuthenticated: false,
};

export const authSlice = createSlice({
  name: '@auth/auth',
  initialState: initialAuthState,

  reducers: {
    loginRequest: (state, action: PayloadAction<LoginPayload>) => {
      state.loading = true;
      state.error = null;
    },

    loginSuccess: (state, action: PayloadAction<AuthCredentials>) => {
      state.loading = false;
      state.error = null;
      state.user = action.payload.user;
      state.account = action.payload.account;
      state.role = action.payload.role;
      state.isAuthenticated = true;
    },

    loginFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    logout: (state) => {
      state.user = null;
      state.account = null;
      state.role = null;
      state.loading = false;
      state.error = null;
      state.isAuthenticated = false;
    },

    setCredentials: (state, action: PayloadAction<AuthCredentials>) => {
      state.user = action.payload.user;
      state.account = action.payload.account;
      state.role = action.payload.role;
      state.isAuthenticated = true;
      state.error = null;
    },

    clearCredentials: (state) => {
      state.user = null;
      state.account = null;
      state.role = null;
      state.isAuthenticated = false;
    },
  },

  selectors: {
    selectUser: (state: AuthState) => state.user,
    selectAccount: (state: AuthState) => state.account,
    selectRole: (state: AuthState) => state.role,
    selectAuthLoading: (state: AuthState) => state.loading,
    selectAuthError: (state: AuthState) => state.error,
    selectIsAuthenticated: (state: AuthState) => state.isAuthenticated,
  },
});

export const {
  selectUser,
  selectAccount,
  selectRole,
  selectAuthLoading,
  selectAuthError,
  selectIsAuthenticated,
} = authSlice.selectors;
