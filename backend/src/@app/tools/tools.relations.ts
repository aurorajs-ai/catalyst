/**
 * @aurora-catalyst-generated
 * @source blueprint/tools
 */
import { defineRelations } from 'drizzle-orm';

import { toolsAssistantConversationTable } from '@app/tools/assistant-conversation/index.js';
import { toolsAssistantUsagePolicyTable } from '@app/tools/assistant-usage-policy/index.js';
import { toolsAssistantUsageTable } from '@app/tools/assistant-usage/index.js';
import { toolsCustomFieldDefinitionTable } from '@app/tools/custom-field-definition/index.js';
import { toolsCustomFieldEntityTable } from '@app/tools/custom-field-entity/index.js';
import { toolsCustomFieldGroupTable } from '@app/tools/custom-field-group/index.js';
import { toolsCustomFieldOptionTable } from '@app/tools/custom-field-option/index.js';
import { toolsFileStorageTable } from '@app/tools/file-storage/index.js';
import { toolsKeyValueTable } from '@app/tools/key-value/index.js';
import { toolsMailboxTable } from '@app/tools/mailbox/index.js';
import { toolsMigrationTable } from '@app/tools/migration/index.js';
import { toolsProcedureTable } from '@app/tools/procedure/index.js';
import { toolsTableViewTable } from '@app/tools/table-view/index.js';

export const toolsSchema = {
  toolsKeyValue: toolsKeyValueTable,
  toolsMigration: toolsMigrationTable,
  toolsProcedure: toolsProcedureTable,
  toolsCustomFieldGroup: toolsCustomFieldGroupTable,
  toolsCustomFieldDefinition: toolsCustomFieldDefinitionTable,
  toolsCustomFieldOption: toolsCustomFieldOptionTable,
  toolsCustomFieldEntity: toolsCustomFieldEntityTable,
  toolsMailbox: toolsMailboxTable,
  toolsAssistantUsagePolicy: toolsAssistantUsagePolicyTable,
  toolsAssistantUsage: toolsAssistantUsageTable,
  toolsAssistantConversation: toolsAssistantConversationTable,
  toolsFileStorage: toolsFileStorageTable,
  toolsTableView: toolsTableViewTable,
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
  toolsCustomFieldEntity: {},
  toolsMailbox: {},
  toolsAssistantUsagePolicy: {},
  toolsAssistantUsage: {},
  toolsAssistantConversation: {},
  toolsFileStorage: {},
  toolsTableView: {},
}));
