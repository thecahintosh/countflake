-- Table: connections
-- Stores Snowflake account connection details
CREATE TABLE IF NOT EXISTS connections (
    id SERIAL PRIMARY KEY,
    user_email VARCHAR(255) NOT NULL,
    account_name VARCHAR(255) NOT NULL,
    username VARCHAR(255) NOT NULL,
    password_encrypted TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table: queries
-- Stores query history and calculated costs
CREATE TABLE IF NOT EXISTS queries (
    id SERIAL PRIMARY KEY,
    connection_id INTEGER REFERENCES connections(id) ON DELETE CASCADE,
    query_id VARCHAR(255) UNIQUE NOT NULL,
    query_text TEXT,
    user_name VARCHAR(255),
    warehouse_name VARCHAR(255),
    warehouse_size VARCHAR(50),
    execution_time_ms BIGINT,
    start_time TIMESTAMP,
    credits_used DECIMAL(10, 6),
    cost_usd DECIMAL(10, 4),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table: settings
-- Key-value store for configuration (e.g., credit price)
CREATE TABLE IF NOT EXISTS settings (
    id SERIAL PRIMARY KEY,
    connection_id INTEGER REFERENCES connections(id) ON DELETE CASCADE,
    key VARCHAR(100) NOT NULL,
    value TEXT NOT NULL,
    UNIQUE(connection_id, key)
);

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_queries_connection_id ON queries(connection_id);
CREATE INDEX IF NOT EXISTS idx_queries_start_time ON queries(start_time);
CREATE INDEX IF NOT EXISTS idx_queries_cost_usd ON queries(cost_usd DESC);
CREATE INDEX IF NOT EXISTS idx_queries_user_name ON queries(user_name);