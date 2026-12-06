ALTER TABLE tasks ADD COLUMN account_id BIGINT;
CREATE INDEX idx_tasks_account_id ON tasks(account_id);
