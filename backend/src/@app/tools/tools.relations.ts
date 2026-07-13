/**
 * @aurora-catalyst-generated
 * @source cliter/tools
 */
import { defineRelations } from 'drizzle-orm';

import { toolsCustomFieldDefinitionTable } from '@app/tools/custom-field-definition';
import { toolsCustomFieldGroupTable } from '@app/tools/custom-field-group';
import { toolsCustomFieldGroupEntityTable } from '@app/tools/custom-field-group-entity';
import { toolsCustomFieldOptionTable } from '@app/tools/custom-field-option';
import { toolsKeyValueTable } from '@app/tools/key-value';
import { toolsMigrationTable } from '@app/tools/migration';
import { toolsProcedureTable } from '@app/tools/procedure';

export const toolsSchema = {
  toolsKeyValue: toolsKeyValueTable,
  toolsMigration: toolsMigrationTable,
  toolsProcedure: toolsProcedureTable,
  toolsCustomFieldGroup: toolsCustomFieldGroupTable,
  toolsCustomFieldDefinition: toolsCustomFieldDefinitionTable,
  toolsCustomFieldOption: toolsCustomFieldOptionTable,
  toolsCustomFieldGroupEntity: toolsCustomFieldGroupEntityTable,
};

export const toolsRelations = defineRelations(toolsSchema, (r) => ({
  toolsKeyValue: {},
  toolsMigration: {},
  toolsProcedure: {},
  toolsCustomFieldGroup: {},
  toolsCustomFieldDefinition: {
    group: r.one.toolsCustomFieldGroup({
      from: r.toolsCustomFieldDefinition.groupId,
      to: r.toolsCustomFieldGroup.id,
    }),
  },
  toolsCustomFieldOption: {
    definition: r.one.toolsCustomFieldDefinition({
      from: r.toolsCustomFieldOption.definitionId,
      to: r.toolsCustomFieldDefinition.id,
    }),
  },
  toolsCustomFieldGroupEntity: {
    group: r.one.toolsCustomFieldGroup({
      from: r.toolsCustomFieldGroupEntity.groupId,
      to: r.toolsCustomFieldGroup.id,
    }),
  },
}));
