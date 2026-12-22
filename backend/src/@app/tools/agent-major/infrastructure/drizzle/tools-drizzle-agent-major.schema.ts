/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-major.module.yaml
 */
import { toolsAgentTable } from '@app/tools/agent/infrastructure/drizzle/tools-drizzle-agent.schema.js';
import {
  bigint,
  date,
  integer,
  json,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const toolsAgentMajorTable = pgTable(
  'tools_agent_major',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    agentId: uuid('agent_id')
      .notNull()
      .references(() => toolsAgentTable.id, { onDelete: 'restrict' }),
    number: integer('number').notNull(),
    inputDefinition: json('input_definition').notNull(),
    outputSchema: text('output_schema').notNull(),
    comparators: json('comparators').notNull(),
    notStored: json('not_stored').notNull(),
    shapeHash: varchar('shape_hash', { length: 64 }).notNull(),
    state: varchar('state'),
    stateMessage: text('state_message'),
    checkedAt: timestamp('checked_at', { mode: 'string', withTimezone: true }),
    modelRetiresAt: date('model_retires_at', { mode: 'string' }),
    modelWarning: text('model_warning'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_agent_major_row_id').on(table.rowId),
    uniqueIndex('tools_agent_major_agent_id_number').on(table.agentId, table.number),
  ],
);
