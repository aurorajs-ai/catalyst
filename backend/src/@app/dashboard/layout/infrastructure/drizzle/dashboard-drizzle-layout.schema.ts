/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout.module.yaml
 *
 * MANUALLY MAINTAINED indexes — re-apply after regen:
 * the PARTIAL UNIQUE index on account_id WHERE role_id IS NULL is hand-added below. It cannot
 * be expressed in the aurora YAML (the field-level `index` property only emits simple
 * unique/index, with no `where` clause), so it lives here. Drizzle's schema-as-code is a
 * query-only mapping over a DB structure that drizzle-kit does not fully re-derive on its own —
 * this index is the DB-level source of truth and must be reconciled by hand on every regen. It
 * enforces at-most-one per-user layout per account at the database level, removing the
 * find-or-create TOCTOU in save-my-layout (two concurrent saves would otherwise create two
 * layouts — BR-DASHBOARD-LAYOUT-001, #6). Scoped to role_id IS NULL so the future role-template
 * story is unaffected.
 */
import { sql } from 'drizzle-orm';
import { bigint, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const dashboardLayoutTable = pgTable(
  'dashboard_layout',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    accountId: uuid('account_id'),
    roleId: uuid('role_id'),
    name: varchar('name', { length: 128 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('dashboard_layout_row_id').on(table.rowId),
    // MANUALLY MAINTAINED (#6) — partial unique: at most one per-user layout per account.
    // Closes the find-or-create TOCTOU in save-my-layout. Not YAML-expressible (no `where`).
    uniqueIndex('dashboard_layout_account_id_unique')
      .on(table.accountId)
      .where(sql`role_id IS NULL`),
  ],
);
