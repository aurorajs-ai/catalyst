/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import {
  bigint,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const sapIntegrationSapPullRecordTable = pgTable(
  'sap_integration_sap_pull_record',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    businessObjectCode: varchar('business_object_code', { length: 64 }).notNull(),
    sapKey: varchar('sap_key', { length: 255 }).notNull(),
    payload: jsonb('payload').notNull(),
    status: varchar('status').notNull().default('PENDING'),
    attempts: integer('attempts').notNull().default(0),
    errorMessage: text('error_message'),
    processedAt: timestamp('processed_at', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('sap_integration_sap_pull_record_row_id').on(table.rowId),
    index('sap_int_pull_record_bo_code_status').on(table.businessObjectCode, table.status),
  ],
);
