-- @up
CREATE TABLE IF NOT EXISTS tools_migration (
    id UUID NOT NULL PRIMARY KEY,
    row_id BIGSERIAL NOT NULL UNIQUE,
    name VARCHAR(128) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT false,
    is_executed BOOLEAN NOT NULL DEFAULT false,
    up_script TEXT,
    down_script TEXT,
    execution_order SMALLINT,
    executed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    deleted_at TIMESTAMP WITH TIME ZONE
);

-- @down
DROP TABLE IF EXISTS tools_migration;
