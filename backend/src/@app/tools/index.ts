import {
  ToolsAssistantConversationHandlers,
  ToolsAssistantConversationServices,
  ToolsDrizzleAssistantConversationRepository,
} from './assistant-conversation/index.js';
import {
  ToolsAssistantUsagePolicyHandlers,
  ToolsAssistantUsagePolicyServices,
  ToolsDrizzleAssistantUsagePolicyRepository,
} from './assistant-usage-policy/index.js';
import {
  ToolsAssistantUsageHandlers,
  ToolsAssistantUsageServices,
  ToolsDrizzleAssistantUsageRepository,
} from './assistant-usage/index.js';
import {
  ToolsCustomFieldDefinitionHandlers,
  ToolsCustomFieldDefinitionServices,
  ToolsDrizzleCustomFieldDefinitionRepository,
} from './custom-field-definition/index.js';
import {
  ToolsCustomFieldEntityHandlers,
  ToolsCustomFieldEntityServices,
  ToolsDrizzleCustomFieldEntityRepository,
} from './custom-field-entity/index.js';
import {
  ToolsCustomFieldGroupHandlers,
  ToolsCustomFieldGroupServices,
  ToolsDrizzleCustomFieldGroupRepository,
} from './custom-field-group/index.js';
import {
  ToolsCustomFieldOptionHandlers,
  ToolsCustomFieldOptionServices,
  ToolsDrizzleCustomFieldOptionRepository,
} from './custom-field-option/index.js';
import {
  ToolsDrizzleFileStorageRepository,
  ToolsFileStorageHandlers,
  ToolsFileStorageServices,
} from './file-storage/index.js';
import {
  ToolsDrizzleKeyValueRepository,
  ToolsKeyValueHandlers,
  ToolsKeyValueServices,
} from './key-value/index.js';
import {
  ToolsDrizzleMailboxRepository,
  ToolsMailboxHandlers,
  ToolsMailboxServices,
} from './mailbox/index.js';
import {
  ToolsDrizzleMigrationRepository,
  ToolsMigrationHandlers,
  ToolsMigrationServices,
} from './migration/index.js';
import {
  ToolsDrizzleProcedureRepository,
  ToolsProcedureHandlers,
  ToolsProcedureServices,
} from './procedure/index.js';
import {
  ToolsDrizzleTableViewRepository,
  ToolsTableViewHandlers,
  ToolsTableViewServices,
} from './table-view/index.js';

/**
 * @aurora-catalyst-generated
 * @source blueprint/tools
 */
export const ToolsHandlers = [
  ...ToolsKeyValueHandlers,
  ...ToolsProcedureHandlers,
  ...ToolsMigrationHandlers,
  ...ToolsCustomFieldGroupHandlers,
  ...ToolsCustomFieldDefinitionHandlers,
  ...ToolsCustomFieldOptionHandlers,
  ...ToolsCustomFieldEntityHandlers,
  ...ToolsMailboxHandlers,
  ...ToolsAssistantUsagePolicyHandlers,
  ...ToolsAssistantUsageHandlers,
  ...ToolsAssistantConversationHandlers,
  ...ToolsFileStorageHandlers,
  ...ToolsTableViewHandlers,
];
export const ToolsServices = [
  ...ToolsKeyValueServices,
  ...ToolsProcedureServices,
  ...ToolsMigrationServices,
  ...ToolsCustomFieldGroupServices,
  ...ToolsCustomFieldDefinitionServices,
  ...ToolsCustomFieldOptionServices,
  ...ToolsCustomFieldEntityServices,
  ...ToolsMailboxServices,
  ...ToolsAssistantUsagePolicyServices,
  ...ToolsAssistantUsageServices,
  ...ToolsAssistantConversationServices,
  ...ToolsFileStorageServices,
  ...ToolsTableViewServices,
];
export const ToolsRepositories = [
  ToolsDrizzleKeyValueRepository,
  ToolsDrizzleMigrationRepository,
  ToolsDrizzleProcedureRepository,
  ToolsDrizzleCustomFieldGroupRepository,
  ToolsDrizzleCustomFieldDefinitionRepository,
  ToolsDrizzleCustomFieldOptionRepository,
  ToolsDrizzleCustomFieldEntityRepository,
  ToolsDrizzleMailboxRepository,
  ToolsDrizzleAssistantUsagePolicyRepository,
  ToolsDrizzleAssistantUsageRepository,
  ToolsDrizzleAssistantConversationRepository,
  ToolsDrizzleFileStorageRepository,
  ToolsDrizzleTableViewRepository,
];
