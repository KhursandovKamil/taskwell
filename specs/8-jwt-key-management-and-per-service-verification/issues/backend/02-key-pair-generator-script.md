# 02: Add backend/tools/generate-keys.sh RSA key-pair generator

**What to build:** A script generates an RS256 key pair matching the existing RS256 keys, copies `jwt-private.pem` into `auth-service` (signing side), and copies `jwt-public.pem` into every JWT-verifying service — `auth-service`, `user-service`, `task-service`, `notification-service`, `websocket-service` — at the classpath location each service expects. New developers and CI run this script before services can sign or verify JWTs.

**Blocked by:** 01

**Status:** Implemented

- [x] `backend/tools/generate-keys.sh` generates an RSA key pair matching existing RS256 keys
- [x] Script copies `jwt-private.pem` into `auth-service` at its expected classpath location
- [x] Script copies `jwt-public.pem` into `auth-service`, `user-service`, `task-service`, `notification-service`, and `websocket-service` at their expected classpath locations
- [x] Script is runnable by new developers and CI as a one-time setup step
