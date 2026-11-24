/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import { automationStateMachineMachineTable } from '@app/automation/state-machine-machine/infrastructure/drizzle/automation-drizzle-state-machine-machine.schema.js';
import {
  bigint,
  pgTable,
  smallint,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const automationStateMachineCategoryTable = pgTable(
  'automation_state_machine_category',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    machineId: uuid('machine_id')
      .notNull()
      .references(() => automationStateMachineMachineTable.id),
    code: varchar('code', { length: 64 }).notNull(),
    label: varchar('label', { length: 128 }).notNull(),
    sort: smallint('sort'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('automation_state_machine_category_row_id').on(table.rowId),
    uniqueIndex('automation_state_machine_category_machine_id_code').on(
      table.machineId,
      table.code,
    ),
  ],
);
