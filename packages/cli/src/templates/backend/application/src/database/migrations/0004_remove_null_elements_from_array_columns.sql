-- @up
-- T-33 (evidence: T-29 / PR #122, measured 2026-09-08 on the shared dev
-- database — iam_account.d_tenants had one row whose 15-element array held
-- 12 null elements). A stored null element inside an array column breaks its
-- own GraphQL read: a non-null list type (e.g. `[ID!]!`) nullifies the whole
-- object the moment one element is null, returning HTTP 200 with the failure
-- only visible in `errors`. T-29 closed the entry point (ArrayTypeHandler
-- now rejects a null element on write) but deliberately left already-stored
-- rows untouched — this migration is the follow-up that cleans them.
--
-- Re-measured on 2026-09-12 (pnpm db:query) across every ARRAY column in
-- `information_schema.columns` (13 columns, 13 tables): only `iam_account.
-- d_tenants` has a documented incident. No other array column has ever
-- measured a null element, so only this column is touched here — see
-- catalyst-tools's migrations guidance against "future-proofing" a migration
-- over columns with no evidence of the problem.
--
-- `d_tenants` is `.notNull()` in the Drizzle schema with no `.default(...)`,
-- and the Aurora YAML (cliter/iam/account.aurora.yaml) documents the column
-- as "Required field - empty array indicates no tenant access." An empty
-- array is therefore an explicit, legal domain state, not an
-- ambiguous NULL-vs-empty case: `array_remove(d_tenants, NULL)` leaving `{}`
-- when every element was null is correct and needs no extra branching.
--
-- Idempotent by construction: once the null elements are gone,
-- array_position(d_tenants, NULL) returns NULL and the WHERE clause matches
-- zero rows on any later run.
UPDATE iam_account
SET d_tenants = array_remove(d_tenants, NULL)
WHERE array_position(d_tenants, NULL) IS NOT NULL;

-- @down
-- Not reversible: array_remove discards the null elements and their original
-- positions permanently, so there is no source to restore them from. This is
-- a documented no-op down-script (the tools migration API requires a
-- non-empty downScript), not a true rollback.
SELECT 1;
