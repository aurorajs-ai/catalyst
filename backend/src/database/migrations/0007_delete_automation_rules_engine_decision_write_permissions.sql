-- @up
-- The rules-engine-decision module is read-only: its API exposes no create, update, upsert or
-- delete operation, so those permissions protect nothing. Delete them by name (the unique key),
-- pivot rows first; automation.rulesEngineDecision.access and .get are kept. Idempotent: a second
-- run deletes zero rows.
DELETE FROM iam_permission_role
WHERE permission_id IN (
  SELECT id FROM iam_permission
  WHERE name IN ('automation.rulesEngineDecision.create', 'automation.rulesEngineDecision.update',
                 'automation.rulesEngineDecision.upsert', 'automation.rulesEngineDecision.delete')
);
DELETE FROM iam_permission
WHERE name IN ('automation.rulesEngineDecision.create', 'automation.rulesEngineDecision.update',
               'automation.rulesEngineDecision.upsert', 'automation.rulesEngineDecision.delete');

-- @down
-- Not reversible on purpose: restoring the rows would recreate permissions that no endpoint checks.
SELECT 1;
