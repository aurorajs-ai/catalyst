/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const auditingHttpCommunicationTable = pgTable(
  'auditing_http_communication',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    system: varchar('system', { length: 63 }).notNull(),
    captureLevel: varchar('capture_level').notNull(),
    method: varchar('method', { length: 16 }).notNull(),
    url: varchar('url', { length: 2046 }).notNull(),
    status: smallint('status'),
    durationMs: integer('duration_ms').notNull(),
    error: text('error'),
    actorKind: varchar('actor_kind'),
    actorId: varchar('actor_id', { length: 255 }),
    impersonatedBy: uuid('impersonated_by'),
    tenantIds: uuid('tenant_ids').array().notNull().default([]),
    correlationId: varchar('correlation_id', { length: 255 }).notNull(),
    businessKey: varchar('business_key', { length: 255 }),
    requestHeaders: jsonb('request_headers'),
    responseHeaders: jsonb('response_headers'),
    requestBody: text('request_body'),
    responseBody: text('response_body'),
    requestBodySize: integer('request_body_size'),
    responseBodySize: integer('response_body_size'),
    requestBodyTruncated: boolean('request_body_truncated').notNull().default(false),
    responseBodyTruncated: boolean('response_body_truncated').notNull().default(false),
    startedAt: timestamp('started_at', { mode: 'string', withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }).notNull(),
  },
  (table) => [
    uniqueIndex('auditing_http_communication_row_id').on(table.rowId),
    index('auditing_http_communication_system_started').on(table.system, table.startedAt),
    index('auditing_http_communication_business_key').on(table.businessKey),
    index('auditing_http_communication_started_at').on(table.startedAt),
    index('auditing_http_communication_created_at').on(table.createdAt),
  ],
);
