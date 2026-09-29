/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { toolsStateMachineMachineTable } from '@app/tools/state-machine-machine/infrastructure/drizzle/tools-drizzle-state-machine-machine.schema.js';
import {
  bigint,
  pgTable,
  smallint,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const toolsStateMachineCategoryTable = pgTable(
  'tools_state_machine_category',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    machineId: uuid('machine_id')
      .notNull()
      .references(() => toolsStateMachineMachineTable.id),
    code: varchar('code', { length: 64 }).notNull(),
    label: varchar('label', { length: 128 }).notNull(),
    sort: smallint('sort'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_state_machine_category_row_id').on(table.rowId),
    uniqueIndex('tools_state_machine_category_machine_id_code').on(table.machineId, table.code),
  ],
);
