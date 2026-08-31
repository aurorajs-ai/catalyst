ALTER TABLE "o_auth_credential" ADD COLUMN "impersonator_account_id" uuid;--> statement-breakpoint
CREATE INDEX "o_auth_credential_impersonator_account_id" ON "o_auth_credential" ("impersonator_account_id");--> statement-breakpoint
-- Legacy-enum divergence (see design.md D6 "Native-enum legacy divergence"): grant_type is modeled
-- as varchar in o-auth-drizzle-credential.schema.ts, so drizzle-kit tracks no enum here and never
-- auto-generates an ALTER TYPE. Pre-Drizzle (Sequelize-era) databases still carry grant_type as a
-- native Postgres enum type with only the original 3 labels; without this statement, inserting a
-- credential row with grantType='IMPERSONATION' fails at the database layer on any such database.
-- Hand-added deliberately (coordinator decision, scoped to this change only) — introduces no
-- snapshot drift because Drizzle's model never tracked this native type in the first place.
--
-- Guarded by the same pg_type EXISTS pattern as 20260722165358_normalize-legacy-index-names: a
-- database built purely from this migration history (baseline + since) never created this native
-- enum type at all (grant_type there is plain varchar), so the bare ALTER TYPE statement raised
-- 42704 "type ... does not exist" and failed the whole migration transaction on such a database —
-- boot-blocking. The IF EXISTS guard makes the statement a no-op there. Verified empirically (PG
-- 14.10, this repo's version): ALTER TYPE ... ADD VALUE runs cleanly inside a DO block as long as
-- the new value is not read back within the same transaction, which nothing here does.
--
-- Schema-qualified (joins pg_namespace, filters nspname = 'public'), matching the precedent
-- migration's schemaname='public' filter on pg_indexes: pg_type.typname alone is not unique across
-- schemas, so a same-named type sitting in another schema could satisfy a bare "typname = ..." EXISTS
-- check while the unqualified ALTER TYPE below still resolves the DIFFERENT type via search_path —
-- a guard that says yes for the wrong object.
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'enum_o_auth_credential_grant_type' AND n.nspname = 'public'
  ) THEN
    ALTER TYPE "enum_o_auth_credential_grant_type" ADD VALUE IF NOT EXISTS 'IMPERSONATION';
  END IF;
END $$;