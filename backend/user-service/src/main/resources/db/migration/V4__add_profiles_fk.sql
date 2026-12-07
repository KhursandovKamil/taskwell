ALTER TABLE profiles ADD CONSTRAINT fk_profiles_user FOREIGN KEY (id) REFERENCES users(id);
