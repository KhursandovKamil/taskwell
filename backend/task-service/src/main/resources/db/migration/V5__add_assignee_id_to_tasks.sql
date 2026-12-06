ALTER TABLE tasks ADD COLUMN assignee_id BIGINT;
CREATE INDEX idx_tasks_assignee_id ON tasks(assignee_id);
