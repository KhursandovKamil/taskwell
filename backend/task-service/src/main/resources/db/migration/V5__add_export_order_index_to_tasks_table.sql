CREATE INDEX idx_tasks_account_export_order ON tasks (account_id, updated_on DESC, id);
