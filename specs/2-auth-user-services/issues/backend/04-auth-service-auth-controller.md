# 04: Auth-service authentication controllers

**What to build:** REST controllers for signup, register-user, login, refresh, logout, verify-email, forgot-password, reset-password.

**Blocked by:** 02-auth-service-schema, 03-auth-service-jwt-rs256

**Status:** ready-for-agent

- [ ] `POST /auth/signup` — creates account, sends verification email
- [ ] `POST /auth/register-user` — OWNER/ADMIN only, creates user under account
- [ ] `POST /auth/login` — validates argon2id password, requires is_verified, returns access token + sets refresh cookie
- [ ] `POST /auth/refresh` — validates refresh cookie, rotates token, returns new access token
- [ ] `POST /auth/logout` — revokes refresh token from cookie
- [ ] `POST /auth/verify-email` — marks account/user as verified
- [ ] `POST /auth/forgot-password` — sends temp password by email
- [ ] `POST /auth/reset-password` — validates temp password, sets new argon2id hash
- [ ] All endpoints return appropriate error codes (400, 401, 403, 404, 409)
