/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 *
 * MANUALLY MAINTAINED index, re-apply after a regen: the PARTIAL UNIQUE index on major_id
 * WHERE status = 'ACTIVE' cannot be declared in the YAML (`index` has no `where` clause). It is
 * what keeps one active version per major version under concurrent activations.
 */
import { toolsAgentMajorTable } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.schema.js';
import { sql } from 'drizzle-orm';
import {
  bigint,
  integer,
  json,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const toolsAgentVersionTable = pgTable(
  'tools_agent_version',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    majorId: uuid('major_id')
      .notNull()
      .references(() => toolsAgentMajorTable.id, { onDelete: 'restrict' }),
    minor: integer('minor').notNull(),
    status: varchar('status').notNull().default('DRAFT'),
    provider: varchar('provider', { length: 64 }).notNull(),
    model: varchar('model', { length: 128 }).notNull(),
    effort: varchar('effort', { length: 16 }).notNull(),
    maxTokens: integer('max_tokens').notNull(),
    systemPrompt: text('system_prompt').notNull(),
    messageTemplate: text('message_template').notNull(),
    descriptions: json('descriptions').notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_agent_version_row_id').on(table.rowId),
    uniqueIndex('tools_agent_version_major_id_minor').on(table.majorId, table.minor),
    uniqueIndex('tools_agent_version_major_id_active')
      .on(table.majorId)
      .where(sql`status = 'ACTIVE'`),
  ],
);
