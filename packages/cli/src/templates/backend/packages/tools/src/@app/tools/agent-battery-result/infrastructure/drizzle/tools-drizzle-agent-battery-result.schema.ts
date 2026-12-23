/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { toolsAgentBatteryRunTable } from '@app/tools/agent-battery-run/infrastructure/drizzle/tools-drizzle-agent-battery-run.schema.js';
import { toolsAgentCaseTable } from '@app/tools/agent-case/infrastructure/drizzle/tools-drizzle-agent-case.schema.js';
import { toolsAgentVersionTable } from '@app/tools/agent-version/infrastructure/drizzle/tools-drizzle-agent-version.schema.js';
import {
  bigint,
  index,
  integer,
  json,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const toolsAgentBatteryResultTable = pgTable(
  'tools_agent_battery_result',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    batteryRunId: uuid('battery_run_id')
      .notNull()
      .references(() => toolsAgentBatteryRunTable.id, { onDelete: 'cascade' }),
    agentCaseId: uuid('agent_case_id')
      .notNull()
      .references(() => toolsAgentCaseTable.id, { onDelete: 'cascade' }),
    versionId: uuid('version_id')
      .notNull()
      .references(() => toolsAgentVersionTable.id, { onDelete: 'cascade' }),
    repetition: smallint('repetition').notNull(),
    output: json('output'),
    hits: json('hits'),
    inputTokens: integer('input_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    durationMs: integer('duration_ms'),
    error: text('error'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_agent_battery_result_row_id').on(table.rowId),
    index('tools_agent_battery_result_battery_run_id').on(table.batteryRunId),
    index('tools_agent_battery_result_agent_case_id').on(table.agentCaseId),
  ],
);
