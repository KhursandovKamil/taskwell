CREATE TABLE profiles (
    id BIGINT PRIMARY KEY REFERENCES users(id),
    address VARCHAR(500),
    country_code VARCHAR(10),
    city VARCHAR(100),
    linkedin_url VARCHAR(500),
    facebook_url VARCHAR(500),
    website VARCHAR(500),
    bio TEXT,
    phone VARCHAR(100) NOT NULL,
    inserted_on TIMESTAMP NOT NULL,
    updated_on TIMESTAMP NOT NULL
);
