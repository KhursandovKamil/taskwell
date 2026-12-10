# 01: Axios auth interceptors

**What to build:** Request and response interceptors for Bearer token attachment and automatic refresh on 401.

**Blocked by:** 04-auth-service-auth-controller

**Status:** Implemented

- [x] Request interceptor: attach `Authorization: Bearer <accessToken>` from module-level closure
- [x] Response interceptor: on 401, call `POST /auth/refresh` (withCredentials: true for cookie), retry original request with new token
- [x] Refresh in-flight deduplication: only one refresh call at a time; concurrent requests wait
- [x] On refresh failure: clear token, redirect to `/login`
- [x] `withCredentials: true` on refresh and login requests so cookies are sent
