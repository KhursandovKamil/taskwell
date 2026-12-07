-- Idempotent provisioning of per-service databases on the shared Postgres container.
-- Runs only when the Postgres data volume is initialized.
-- Ticket 02 scope: auth_db and users_db only.
SELECT 'CREATE DATABASE auth_db OWNER taskwell' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'auth_db')\gexec
SELECT 'CREATE DATABASE users_db OWNER taskwell' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'users_db')\gexec
