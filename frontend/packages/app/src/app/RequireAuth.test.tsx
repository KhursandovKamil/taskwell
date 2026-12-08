import { render, screen, cleanup } from '@testing-library/react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from '@modules/auth/_api/authToken';
import { RequireAuth, RequireGuest } from './RequireAuth';

const ProtectedContent = () => (
  <div data-testid="protected-content">Protected</div>
);

const GuestContent = () => <div data-testid="guest-content">Guest</div>;

function setLocation(path: string) {
  window.history.pushState({}, '', path);
}

describe('RequireAuth', () => {
  beforeEach(() => {
    clearAccessToken();
  });

  afterEach(() => {
    cleanup();
    clearAccessToken();
  });

  it('renders children when an access token is present', () => {
    setAccessToken('access-token-1');
    expect(getAccessToken()).toBe('access-token-1');
    setLocation('/tasks');

    render(
      <BrowserRouter>
        <Routes>
          <Route
            path="/tasks"
            element={
              <RequireAuth>
                <ProtectedContent />
              </RequireAuth>
            }
          />
        </Routes>
      </BrowserRouter>,
    );

    expect(screen.getByTestId('protected-content')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/tasks');
  });

  it('redirects to /login with the attempted path as returnTo state', () => {
    expect(getAccessToken()).toBeNull();
    setLocation('/tasks');

    render(
      <BrowserRouter>
        <Routes>
          <Route
            path="/tasks"
            element={
              <RequireAuth>
                <ProtectedContent />
              </RequireAuth>
            }
          />
          <Route
            path="/login"
            element={<div data-testid="login-page" />}
          />
        </Routes>
      </BrowserRouter>,
    );

    expect(window.location.pathname).toBe('/login');
    expect(window.history.state.usr).toEqual({ returnTo: '/tasks' });
    expect(screen.getByTestId('login-page')).toBeInTheDocument();
    expect(screen.queryByTestId('protected-content')).toBeNull();
  });

  it('captures any protected path as the return URL', () => {
    setLocation('/notifications');

    render(
      <BrowserRouter>
        <Routes>
          <Route
            path="/notifications"
            element={
              <RequireAuth>
                <ProtectedContent />
              </RequireAuth>
            }
          />
          <Route
            path="/login"
            element={<div data-testid="login-page" />}
          />
        </Routes>
      </BrowserRouter>,
    );

    expect(window.location.pathname).toBe('/login');
    expect(window.history.state.usr).toEqual({ returnTo: '/notifications' });
  });
});

describe('RequireGuest', () => {
  beforeEach(() => {
    clearAccessToken();
  });

  afterEach(() => {
    cleanup();
    clearAccessToken();
  });

  it('renders children when no access token is present', () => {
    expect(getAccessToken()).toBeNull();
    setLocation('/login');

    render(
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              <RequireGuest>
                <GuestContent />
              </RequireGuest>
            }
          />
          <Route
            path="/"
            element={<div data-testid="dashboard" />}
          />
        </Routes>
      </BrowserRouter>,
    );

    expect(screen.getByTestId('guest-content')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
  });

  it('redirects to / when an access token is present', () => {
    setAccessToken('access-token-1');
    setLocation('/login');

    render(
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              <RequireGuest>
                <GuestContent />
              </RequireGuest>
            }
          />
          <Route
            path="/"
            element={<div data-testid="dashboard" />}
          />
        </Routes>
      </BrowserRouter>,
    );

    expect(window.location.pathname).toBe('/');
    expect(screen.getByTestId('dashboard')).toBeInTheDocument();
    expect(screen.queryByTestId('guest-content')).toBeNull();
  });
});
