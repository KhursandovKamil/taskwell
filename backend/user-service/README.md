# User Service

User service: owns `users_db` (`users`, `profiles`) and connects only to it. Auth state stays in `auth_db` owned by `auth-service`; the two services talk through a synchronous REST client.

## Build & run

```bash
# From the backend root
mvn -P user-service
```

The profile builds `common` + `user-service` and runs the app on **port 8082**.

## Configuration

`src/main/resources/application.yaml`:

- Datasource: `jdbc:postgresql://localhost:5432/users_db`
- Hibernate: `ddl-auto=update`; Flyway migrations enabled
- `authservice.url`: `http://localhost:8081`
- JWT public key: `classpath:keys/jwt-public.pem` (generate with `./backend/tools/generate-keys.sh`)

## Local database

```bash
# With a locally running Postgres (e.g. the docker container):
createdb -U taskwell users_db
# or
psql -h localhost -U taskwell -d postgres -c "CREATE DATABASE users_db OWNER taskwell;"
```

## Database schema (versioned migrations)

`src/main/resources/db/migration/`:

| Migration | Description |
|-----------|-------------|
| `V1__create_users_table.sql` | `users` table (`id, parent_id, first_name, last_name, surname, email, username, is_deleted`) |
| `V2__create_profiles_table.sql` | `profiles` table, 1:1 with `users` (mandatory `phone`; optional `address`, `country_code`, `city`, `linkedin_url`, `facebook_url`, `website`, `bio`) |
| `V3__add_is_hidden_to_users_table.sql` | `is_hidden` flag on `users` |
| `V4__add_profiles_fk.sql` | Foreign key from `profiles` to `users` |

## REST API

Base path: `/users` (port 8082). Requires a JWT; role rules in parentheses.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/users` | List users (`OWNER`, `ADMIN`) |
| `GET` | `/users/{id}` | Get a user (`OWNER`, `ADMIN`) |
| `GET` | `/users/{id}/membership` | Get `id`, `parentId` and `isDeleted` of a user in the caller's own account (any authenticated caller). `200` / `404`. |
| `POST` | `/users` | Create a user (`OWNER`, `ADMIN`) |
| `PUT` | `/users/{id}` | Update a user (`OWNER`, `ADMIN`) |
| `PUT` | `/users/{id}/sync` | Sync a user with auth-service (`OWNER`, `ADMIN`) |
| `DELETE` | `/users/{id}` | Delete a user (`OWNER`, `ADMIN`) |
| `DELETE` | `/users/account` | Delete the account (`OWNER`) |
| `GET` | `/users/{id}/profile` | Get a profile (`OWNER`, `ADMIN`, or the user themselves) |
| `POST` | `/users/{id}/profile` | Create a profile |
| `PUT` | `/users/{id}/profile` | Update a profile |

## Docker

Built and run via `docker-compose.yml` (backend root): service `user-service` on `8082`, connecting to `users_db` on `postgres-taskwell-service` (`5432`), which provisions `users_db` alongside `auth_db` via `docker/postgres/initdb/01-create-databases.sql`.
