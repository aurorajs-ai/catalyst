-- @up
-- The table-view module no longer has generated CRUD operations or an administration screen, so
-- its CRUD permissions protect nothing. Delete them by name (the unique key), pivot rows first;
-- the permission tools.tableView.share is kept. Idempotent: a second run deletes zero rows.
DELETE FROM iam_permission_role
WHERE permission_id IN (
  SELECT id FROM iam_permission
  WHERE name IN ('tools.tableView.access', 'tools.tableView.get', 'tools.tableView.create',
                 'tools.tableView.update', 'tools.tableView.upsert', 'tools.tableView.delete')
);
DELETE FROM iam_permission
WHERE name IN ('tools.tableView.access', 'tools.tableView.get', 'tools.tableView.create',
               'tools.tableView.update', 'tools.tableView.upsert', 'tools.tableView.delete');

-- @down
-- Not reversible on purpose: restoring the rows would recreate permissions that no endpoint checks.
SELECT 1;
