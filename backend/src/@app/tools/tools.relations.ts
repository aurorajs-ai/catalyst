/**
 * @aurora-catalyst-generated
 * @source cliter/tools
 */
import { defineRelations } from 'drizzle-orm';

import { toolsKeyValueTable } from '@app/tools/key-value';
import { toolsMigrationTable } from '@app/tools/migration';
import { toolsProcedureTable } from '@app/tools/procedure';

export const toolsSchema = {
  toolsKeyValue: toolsKeyValueTable,
  toolsMigration: toolsMigrationTable,
  toolsProcedure: toolsProcedureTable,
};

export const toolsRelations = defineRelations(toolsSchema, (r) => ({
  toolsKeyValue: {},
  toolsMigration: {},
  toolsProcedure: {},
}));
