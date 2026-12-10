# 07: Frontend — Auth Redux slice and saga

**What to build:** Redux Toolkit slice for auth state (authenticated user, account, role, loading, error) and Redux Saga for async auth flows (login, logout, register). Slice registered in store, saga added to rootSaga.

**Blocked by:** 01-axios-auth-interceptors, 02-token-storage-closure

**Status:** Implemented

- [x] `authSlice`: login request/success/failure, logout, setCredentials, clearCredentials
- [x] `authSaga`: handle login (API call + store token), handle logout (call API + clear token)
- [x] `authSlice` registered in `src/store/store.ts`
- [x] `authSaga` added to `rootSaga`
