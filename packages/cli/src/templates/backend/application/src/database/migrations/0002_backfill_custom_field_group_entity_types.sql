-- @up
-- remodel-custom-field-group-association (design.md D6): aggregate the
-- existing custom_field_group_entity pivot rows into per-group entity_types
-- arrays before the pivot is dropped. Only non-soft-deleted associations
-- contribute (deleted_at IS NULL). CREATE INDEX CONCURRENTLY is deliberately
-- NOT used here — it would break the run-scripts transaction; the GIN index
-- itself was already added via drizzle-kit in a prior migration.
UPDATE tools_custom_field_group g
SET entity_types = sub.arr
FROM (
  SELECT group_id, array_agg(entity_type) AS arr
  FROM tools_custom_field_group_entity
  WHERE deleted_at IS NULL
  GROUP BY group_id
) sub
WHERE g.id = sub.group_id;

-- @down
UPDATE tools_custom_field_group SET entity_types = NULL;
