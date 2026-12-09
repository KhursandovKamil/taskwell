export type Role = 'OWNER' | 'ADMIN' | 'USER';

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
}

export interface AuthAccount {
  id: string;
}

export interface AuthCredentials {
  user: AuthUser;
  account: AuthAccount;
  role: Role;
}

export interface AuthState {
  user: AuthUser | null;
  account: AuthAccount | null;
  role: Role | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  initializing: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
  account: AuthAccount;
  role: Role;
}

export interface SignupResponse {
  accountId: string;
}

export interface RegisterUserRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: Role;
}

export interface RegisterUserResponse {
  userId: string;
}

export interface VerifyEmailRequest {
  token: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  tempPassword: string;
  newPassword: string;
}
