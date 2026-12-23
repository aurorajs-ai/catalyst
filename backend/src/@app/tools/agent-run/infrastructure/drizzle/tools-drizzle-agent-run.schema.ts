/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
import { toolsAgentVersionTable } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.schema.js';
import {
  bigint,
  boolean,
  index,
  integer,
  json,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const toolsAgentRunTable = pgTable(
  'tools_agent_run',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    versionId: uuid('version_id')
      .notNull()
      .references(() => toolsAgentVersionTable.id, { onDelete: 'restrict' }),
    model: varchar('model', { length: 128 }),
    status: varchar('status').notNull(),
    isPinned: boolean('is_pinned').notNull().default(false),
    isDeferred: boolean('is_deferred').notNull().default(false),
    input: json('input'),
    output: json('output'),
    finalValues: json('final_values'),
    inputTokens: integer('input_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    durationMs: integer('duration_ms'),
    error: text('error'),
    deferredReference: varchar('deferred_reference', { length: 255 }),
    erasedAt: timestamp('erased_at', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_agent_run_row_id').on(table.rowId),
    index('tools_agent_run_version_id_created_at').on(table.versionId, table.createdAt),
    index('tools_agent_run_deferred_reference').on(table.deferredReference),
  ],
);
