# 08: Frontend — Route protection

**What to build:** Router wraps protected routes (`/tasks`, `/notifications`, `/users`, etc.) so unauthenticated users are redirected to `/login`. Auth pages (`/login`, `/signup`) redirect authenticated users away.

**Blocked by:** 07-auth-slice-saga

**Status:** Implemented

- [x] `RequireAuth` wrapper component or route guard
- [x] `/tasks`, `/notifications`, `/users`, `/register-user` require authentication
- [x] `/login`, `/signup`, `/verify-email`, `/forgot-password`, `/reset-password` redirect if already authenticated
- [x] Unauthenticated access to protected route redirects to `/login` with return URL
