-- @up
CREATE TABLE IF NOT EXISTS example_demo (
    id UUID NOT NULL PRIMARY KEY,
    label VARCHAR(128) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE
);

-- @down
DROP TABLE IF EXISTS example_demo;
