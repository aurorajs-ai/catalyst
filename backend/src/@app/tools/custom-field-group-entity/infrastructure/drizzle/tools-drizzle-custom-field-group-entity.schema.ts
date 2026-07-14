/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { bigint, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const toolsCustomFieldGroupEntityTable = pgTable(
  'tools_custom_field_group_entity',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    groupId: uuid('group_id').notNull(),
    entityType: varchar('entity_type', { length: 128 }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_custom_field_group_entity_row_id').on(table.rowId),
    uniqueIndex('tools_custom_field_group_entity_group_id_entity_type').on(table.groupId, table.entityType),
  ],
);
