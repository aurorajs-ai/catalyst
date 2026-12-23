/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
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

export const toolsAgentCorrectionTable = pgTable(
  'tools_agent_correction',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    runId: uuid('run_id')
      .notNull()
      .references(() => toolsAgentRunTable.id, { onDelete: 'cascade' }),
    fieldPath: varchar('field_path', { length: 255 }).notNull(),
    answeredValue: json('answered_value'),
    finalValue: json('final_value'),
    status: varchar('status').notNull().default('PENDING'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_agent_correction_row_id').on(table.rowId),
    index('tools_agent_correction_run_id').on(table.runId),
  ],
);
