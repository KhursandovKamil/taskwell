-- Seed demo tasks (default 200 per user) with random 5-10 checklist items each.
-- Safe to re-run: truncates tables first (checklist_items first due to FK).
--
-- Users live in other databases (auth_db / users_db), so list them in seed_users below
-- as (account_id, assignee_id). For an account itself (no parent) use the same id for both.
-- Check current ids: psql -d auth_db -c 'select id, parent_id, username from users'
-- Run:  psql -h localhost -U taskwell -d tasks_db -f feed-tasks.sql
-- Override the per-user count with: -v tasks_per_user=50

\if :{?tasks_per_user}
\else
\set tasks_per_user 200
\endif

TRUNCATE TABLE checklist_items RESTART IDENTITY CASCADE;
TRUNCATE TABLE tasks RESTART IDENTITY CASCADE;

CREATE TEMP TABLE seed_users (account_id BIGINT NOT NULL, assignee_id BIGINT NOT NULL);
INSERT INTO seed_users (account_id, assignee_id) VALUES
    (1, 1)
    -- , (1, 2)   -- add more users here: (account_id, user_id)
;

INSERT INTO tasks (name, description, status, account_id, assignee_id, is_deleted, inserted_on, updated_on)
SELECT
    'Demo Task ' || gs || ' (user ' || su.assignee_id || ')' AS name,
    'Auto-generated demo task number ' || gs || ' for user ' || su.assignee_id
        || ' (account ' || su.account_id || ') for local development and smoke testing.' AS description,
    (ARRAY['TODO', 'IN_PROGRESS', 'DONE', 'CANCELLED'])[floor(random() * 4 + 1)::int] AS status,
    su.account_id,
    su.assignee_id,
    FALSE AS is_deleted,
    (timestamp '2024-01-01 00:00:00' + random() * (timestamp '2024-12-31 23:59:59' - timestamp '2024-01-01 00:00:00')) AS inserted_on,
    (timestamp '2024-01-01 00:00:00' + random() * (timestamp '2024-12-31 23:59:59' - timestamp '2024-01-01 00:00:00')) AS updated_on
FROM seed_users su
CROSS JOIN LATERAL generate_series(1, :tasks_per_user) AS gs;

-- Materialize a random item count per task first so each task gets its own 5-10 range.
WITH task_counts AS (
    SELECT id, floor(random() * 6 + 5)::int AS item_count
    FROM tasks
)
INSERT INTO checklist_items (task_id, title, is_completed, inserted_on, updated_on)
SELECT
    tc.id AS task_id,
    'Checklist item ' || i || ' for task ' || tc.id AS title,
    (random() < 0.5) AS is_completed,
    (timestamp '2024-01-01 00:00:00' + random() * (timestamp '2024-12-31 23:59:59' - timestamp '2024-01-01 00:00:00')) AS inserted_on,
    (timestamp '2024-01-01 00:00:00' + random() * (timestamp '2024-12-31 23:59:59' - timestamp '2024-01-01 00:00:00')) AS updated_on
FROM task_counts tc
CROSS JOIN LATERAL generate_series(1, tc.item_count) AS i;
