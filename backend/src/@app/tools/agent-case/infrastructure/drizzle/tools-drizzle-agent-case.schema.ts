/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { toolsAgentMajorTable } from '@app/tools/agent-major/infrastructure/drizzle/tools-drizzle-agent-major.schema.js';
import { toolsAgentRunTable } from '@app/tools/agent-run/infrastructure/drizzle/tools-drizzle-agent-run.schema.js';
import {
  bigint,
  index,
  json,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const toolsAgentCaseTable = pgTable(
  'tools_agent_case',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    majorId: uuid('major_id')
      .notNull()
      .references(() => toolsAgentMajorTable.id, { onDelete: 'restrict' }),
    name: varchar('name', { length: 255 }).notNull(),
    input: json('input'),
    startingData: json('starting_data'),
    expectedValues: json('expected_values').notNull(),
    runId: uuid('run_id').references(() => toolsAgentRunTable.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_agent_case_row_id').on(table.rowId),
    index('tools_agent_case_major_id').on(table.majorId),
    index('tools_agent_case_run_id').on(table.runId),
  ],
);
