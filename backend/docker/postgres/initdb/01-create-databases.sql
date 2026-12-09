-- Idempotent provisioning of per-service databases on the shared Postgres container.
-- Runs only when the Postgres data volume is initialized.
SELECT 'CREATE DATABASE auth_db OWNER taskwell' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'auth_db')\gexec
SELECT 'CREATE DATABASE users_db OWNER taskwell' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'users_db')\gexec
SELECT 'CREATE DATABASE tasks_db OWNER taskwell' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'tasks_db')\gexec
SELECT 'CREATE DATABASE notifications_db OWNER taskwell' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'notifications_db')\gexec
