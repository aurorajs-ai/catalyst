/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import {
  bigint,
  boolean,
  date,
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const sapIntegrationSapPullSourceTable = pgTable(
  'sap_integration_sap_pull_source',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    businessObjectCode: varchar('business_object_code', { length: 64 }).notNull(),
    service: varchar('service', { length: 128 }).notNull(),
    entitySet: varchar('entity_set', { length: 128 }).notNull(),
    keyField: varchar('key_field', { length: 128 }).notNull(),
    expand: varchar('expand', { length: 1024 }),
    select: varchar('select', { length: 2048 }),
    creationDateField: varchar('creation_date_field', { length: 64 }).notNull(),
    creationTimeField: varchar('creation_time_field', { length: 64 }).notNull(),
    changeDateField: varchar('change_date_field', { length: 64 }).notNull(),
    changeTimeField: varchar('change_time_field', { length: 64 }).notNull(),
    pageSize: integer('page_size').notNull().default(500),
    intervalMinutes: integer('interval_minutes').notNull().default(15),
    overlapSeconds: integer('overlap_seconds').notNull().default(600),
    maxAttempts: integer('max_attempts').notNull().default(5),
    retentionDays: integer('retention_days').notNull().default(30),
    isActive: boolean('is_active').notNull().default(false),
    watermarkDate: date('watermark_date', { mode: 'string' }),
    watermarkTime: varchar('watermark_time', { length: 8 }),
    creationWatermarkDate: date('creation_watermark_date', { mode: 'string' }),
    creationWatermarkTime: varchar('creation_watermark_time', { length: 8 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('sap_integration_sap_pull_source_row_id').on(table.rowId),
    uniqueIndex('sap_integration_sap_pull_source_business_object_code').on(
      table.businessObjectCode,
    ),
  ],
);
