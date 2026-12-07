-- Seed 200 demo tasks with random 5-10 checklist items each.
-- Safe to re-run: truncates tables first (checklist_items first due to FK).

TRUNCATE TABLE checklist_items RESTART IDENTITY CASCADE;
TRUNCATE TABLE tasks RESTART IDENTITY CASCADE;

INSERT INTO tasks (name, description, status, inserted_on, updated_on)
SELECT
    'Demo Task ' || gs AS name,
    'Auto-generated demo task number ' || gs || ' for local development and smoke testing.' AS description,
    (ARRAY['TODO', 'IN_PROGRESS', 'DONE', 'CANCELLED'])[floor(random() * 4 + 1)::int] AS status,
    (timestamp '2024-01-01 00:00:00' + random() * (timestamp '2024-12-31 23:59:59' - timestamp '2024-01-01 00:00:00')) AS inserted_on,
    (timestamp '2024-01-01 00:00:00' + random() * (timestamp '2024-12-31 23:59:59' - timestamp '2024-01-01 00:00:00')) AS updated_on
FROM generate_series(1, 200) AS gs;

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
