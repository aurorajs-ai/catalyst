/**
 * @aurora-catalyst-generated
 * @source blueprint/tools
 */
import { defineRelations } from 'drizzle-orm';

import { toolsAgentActivationTable } from '@app/tools/agent-activation/index.js';
import { toolsAgentBatteryResultTable } from '@app/tools/agent-battery-result/index.js';
import { toolsAgentBatteryRunTable } from '@app/tools/agent-battery-run/index.js';
import { toolsAgentCaseTable } from '@app/tools/agent-case/index.js';
import { toolsAgentCorrectionTable } from '@app/tools/agent-correction/index.js';
import { toolsAgentMajorTable } from '@app/tools/agent-major/index.js';
import { toolsAgentRunTable } from '@app/tools/agent-run/index.js';
import { toolsAgentVersionTable } from '@app/tools/agent-version/index.js';
import { toolsAgentTable } from '@app/tools/agent/index.js';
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
  toolsAgent: toolsAgentTable,
  toolsAgentMajor: toolsAgentMajorTable,
  toolsAgentVersion: toolsAgentVersionTable,
  toolsAgentRun: toolsAgentRunTable,
  toolsAgentCase: toolsAgentCaseTable,
  toolsAgentBatteryRun: toolsAgentBatteryRunTable,
  toolsAgentActivation: toolsAgentActivationTable,
  toolsAgentCorrection: toolsAgentCorrectionTable,
  toolsAgentBatteryResult: toolsAgentBatteryResultTable,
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
  toolsAgent: {},
  toolsAgentMajor: {
    agent: r.one.toolsAgent({
      from: r.toolsAgentMajor.agentId,
      to: r.toolsAgent.id,
    }),
  },
  toolsAgentVersion: {
    major: r.one.toolsAgentMajor({
      from: r.toolsAgentVersion.majorId,
      to: r.toolsAgentMajor.id,
    }),
  },
  toolsAgentRun: {
    version: r.one.toolsAgentVersion({
      from: r.toolsAgentRun.versionId,
      to: r.toolsAgentVersion.id,
    }),
  },
  toolsAgentCase: {
    major: r.one.toolsAgentMajor({
      from: r.toolsAgentCase.majorId,
      to: r.toolsAgentMajor.id,
    }),
    run: r.one.toolsAgentRun({
      from: r.toolsAgentCase.runId,
      to: r.toolsAgentRun.id,
    }),
  },
  toolsAgentBatteryRun: {
    major: r.one.toolsAgentMajor({
      from: r.toolsAgentBatteryRun.majorId,
      to: r.toolsAgentMajor.id,
    }),
    candidateVersion: r.one.toolsAgentVersion({
      from: r.toolsAgentBatteryRun.candidateVersionId,
      to: r.toolsAgentVersion.id,
    }),
    activeVersion: r.one.toolsAgentVersion({
      from: r.toolsAgentBatteryRun.activeVersionId,
      to: r.toolsAgentVersion.id,
    }),
  },
  toolsAgentActivation: {
    version: r.one.toolsAgentVersion({
      from: r.toolsAgentActivation.versionId,
      to: r.toolsAgentVersion.id,
    }),
    previousVersion: r.one.toolsAgentVersion({
      from: r.toolsAgentActivation.previousVersionId,
      to: r.toolsAgentVersion.id,
    }),
    batteryRun: r.one.toolsAgentBatteryRun({
      from: r.toolsAgentActivation.batteryRunId,
      to: r.toolsAgentBatteryRun.id,
    }),
  },
  toolsAgentCorrection: {
    run: r.one.toolsAgentRun({
      from: r.toolsAgentCorrection.runId,
      to: r.toolsAgentRun.id,
    }),
  },
  toolsAgentBatteryResult: {
    batteryRun: r.one.toolsAgentBatteryRun({
      from: r.toolsAgentBatteryResult.batteryRunId,
      to: r.toolsAgentBatteryRun.id,
    }),
    agentCase: r.one.toolsAgentCase({
      from: r.toolsAgentBatteryResult.agentCaseId,
      to: r.toolsAgentCase.id,
    }),
    version: r.one.toolsAgentVersion({
      from: r.toolsAgentBatteryResult.versionId,
      to: r.toolsAgentVersion.id,
    }),
  },
}));
