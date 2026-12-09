# Auth Service

Authentication service: signup, login, refresh-token rotation with reuse detection (ADR 0005), email verification, and password reset. Signs access tokens with RS256 (ADR 0003). Owns `auth_db` and connects only to it. Runs on **port 8081**.

## Build & run

```bash
# From the backend root
mvn -P auth-service
```

The profile builds `common` + `auth-service`. Requires `auth_db`, a JWT key pair (`./backend/tools/generate-keys.sh`), and an SMTP server (Mailpit, below).

## Configuration

`src/main/resources/application.yaml`:

- Datasource: `jdbc:postgresql://localhost:5432/auth_db` (`taskwell` / `taskwell`)
- SMTP: `SMTP_HOST` (default `localhost`), `SMTP_PORT` (`1025`), `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_AUTH`, `SMTP_STARTTLS_ENABLE`; sender `MAIL_FROM` (`noreply@taskwell.local`)
- JWT: private/public keys at `classpath:keys/jwt-*.pem`; access token TTL 15 min, refresh token TTL 7 days
- Password hashing: Argon2
- Verification token TTL 24 h; temporary password TTL 1 h

## JWT keys

Key files are gitignored. Generate them once per checkout:

```bash
./backend/tools/generate-keys.sh
```

The private key stays in this service; the public key is copied to every service that verifies tokens.

## Local database and SMTP

```bash
psql -h localhost -U taskwell -d postgres -c "CREATE DATABASE auth_db OWNER taskwell;"
brew install mailpit && mailpit      # SMTP on :1025, inbox at http://localhost:8025
```

Via Docker, `docker compose up -d postgres-taskwell-service mailpit` (backend root) provisions both.

## Database schema (Flyway)

`src/main/resources/db/migration/`:

| Migration | Description |
|-----------|-------------|
| `V1__create_users_table.sql` | Auth account table |
| `V2__create_refresh_tokens_table.sql` | Refresh tokens (rotation + reuse detection) |

## REST API

Base path: `/auth` (reached through the gateway at `http://localhost:8080/auth/**`)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/auth/signup` | Create an account; sends a verification email |
| `POST` | `/auth/verify-email` | Verify an email with the token from the email |
| `POST` | `/auth/login` | Log in with `{email, password}`; returns access + refresh tokens |
| `POST` | `/auth/refresh` | Rotate the refresh token and get a new access token |
| `POST` | `/auth/logout` | Revoke the refresh token |
| `POST` | `/auth/forgot-password` | Send a password-reset email |
| `POST` | `/auth/reset-password` | Set a new password using the reset token |
| `POST` | `/auth/register-user` | Create a user under an existing account |
| `PUT` | `/auth/users/{id}` | Update a user |
| `PUT` | `/auth/users/{id}/sync` | Sync a user from user-service |

## Docker

Built and run via `docker-compose.yml` (backend root): service `auth-service` on `8081`, depending on `postgres-taskwell-service` (`5432` → `auth_db`) and `mailpit` (`SMTP_HOST=mailpit`).
