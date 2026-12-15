/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import {
  bigint,
  index,
  jsonb,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const auditingDataChangeTable = pgTable(
  'auditing_data_change',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    event: varchar('event').notNull(),
    modelPath: varchar('model_path', { length: 1022 }).notNull(),
    modelName: varchar('model_name', { length: 255 }).notNull(),
    auditableId: uuid('auditable_id'),
    oldValue: jsonb('old_value'),
    newValue: jsonb('new_value'),
    actorKind: varchar('actor_kind'),
    actorId: varchar('actor_id', { length: 255 }),
    impersonatedBy: uuid('impersonated_by'),
    tenantIds: uuid('tenant_ids').array().notNull().default([]),
    correlationId: varchar('correlation_id', { length: 255 }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }).notNull(),
  },
  (table) => [
    uniqueIndex('auditing_data_change_row_id').on(table.rowId),
    index('auditing_data_change_model_auditable_created').on(
      table.modelName,
      table.auditableId,
      table.createdAt,
    ),
    index('auditing_data_change_created_at').on(table.createdAt),
  ],
);
