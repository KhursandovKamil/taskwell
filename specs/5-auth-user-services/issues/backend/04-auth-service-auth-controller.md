# 04: Auth-service authentication controllers

**What to build:** REST controllers for signup, register-user, login, refresh, logout, verify-email, forgot-password, reset-password.

**Blocked by:** 02-auth-service-schema, 03-auth-service-jwt-rs256

**Status:** Implemented

- [x] `POST /auth/signup` — creates account, sends verification email
- [x] `POST /auth/register-user` — OWNER/ADMIN only, creates user under account
- [x] `POST /auth/login` — validates argon2id password, requires is_verified, returns access token + sets refresh cookie
- [x] `POST /auth/refresh` — validates refresh cookie, rotates token, returns new access token
- [x] `POST /auth/logout` — revokes refresh token from cookie
- [x] `POST /auth/verify-email` — marks account/user as verified
- [x] `POST /auth/forgot-password` — sends temp password by email
- [x] `POST /auth/reset-password` — validates temp password, sets new argon2id hash
- [x] All endpoints return appropriate error codes (400, 401, 403, 404, 409)
