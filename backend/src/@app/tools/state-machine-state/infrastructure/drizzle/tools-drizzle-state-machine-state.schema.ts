/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { toolsStateMachineCategoryTable } from '@app/tools/state-machine-category/infrastructure/drizzle/tools-drizzle-state-machine-category.schema.js';
import { toolsStateMachineMachineTable } from '@app/tools/state-machine-machine/infrastructure/drizzle/tools-drizzle-state-machine-machine.schema.js';
import {
  bigint,
  boolean,
  pgTable,
  smallint,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const toolsStateMachineStateTable = pgTable(
  'tools_state_machine_state',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    machineId: uuid('machine_id')
      .notNull()
      .references(() => toolsStateMachineMachineTable.id),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => toolsStateMachineCategoryTable.id),
    code: varchar('code', { length: 64 }).notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    color: varchar('color', { length: 8 }),
    isInitial: boolean('is_initial').notNull().default(false),
    isMinimum: boolean('is_minimum').notNull().default(false),
    sort: smallint('sort'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_state_machine_state_row_id').on(table.rowId),
    uniqueIndex('tools_state_machine_state_machine_id_code').on(table.machineId, table.code),
  ],
);
