/**
 * @aurora-catalyst-generated
 * @source blueprint/tools
 */
import {
  ToolsAgentBatteryService,
  ToolsAgentCaseService,
  ToolsAgentFinalValuesService,
  ToolsAgentMonthUsageService,
  ToolsAgentRegistryService,
  ToolsAgentRunnerService,
  ToolsAgentStateService,
  ToolsAgentVersionLockService,
  ToolsLoadAgentsService,
} from '@app/tools/agent/shared/services/index.js';
import { ToolsAssistantConversationRetentionService } from '@app/tools/assistant-conversation/shared/services/index.js';
import {
  ToolsCustomFieldDefinitionResolverService,
  ToolsCustomFieldValueValidatorService,
} from '@app/tools/custom-field-definition/shared/services/index.js';
import { ToolsCustomFieldValueRepositoryRegistryService } from '@app/tools/custom-field-entity/shared/services/index.js';
import {
  ToolsFileStorageConnectionTestService,
  ToolsFileStorageWriterService,
} from '@app/tools/file-storage/shared/services/index.js';
import { ToolsHandlers, ToolsRepositories, ToolsServices } from '@app/tools/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { ToolsMailboxSenderService } from '@app/tools/mailbox/shared/services/index.js';
import {
  ToolsExecuteMigrationService,
  ToolsLoadMigrationsService,
} from '@app/tools/migration/shared/services/index.js';
import {
  ToolsExecuteProcedureService,
  ToolsLoadProceduresService,
} from '@app/tools/procedure/shared/services/index.js';
import { boundedContexts, permissions } from '@app/tools/tools.seed.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import {
  ToolsAgentRegistrarAdapter,
  ToolsAgentRunnerAdapter,
} from '@bridges/tools/agent/adapters/index.js';
import { ToolsCustomFieldEntityRegistrarAdapter } from '@bridges/tools/custom-field-entity/adapters/index.js';
import {
  ToolsCustomFieldDefinitionReaderAdapter,
  ToolsCustomFieldSeederAdapter,
  ToolsCustomFieldValueStoreAdapter,
} from '@bridges/tools/custom-field/adapters/index.js';
import { ToolsFileStorageWriterAdapter } from '@bridges/tools/file-storage/adapters/index.js';
import {
  ToolsKeyValueConfigAdapter,
  ToolsKeyValueSeederAdapter,
} from '@bridges/tools/key-value/adapters/index.js';
import {
  ToolsMailboxInboundAdapter,
  ToolsMailboxSenderAdapter,
} from '@bridges/tools/mailbox/adapters/index.js';
import { FileStorageCatalogProvidersModule } from '@config/file-storage/index.js';
import { MailboxCatalogProvidersModule, MailboxReaderModule } from '@config/mailbox/index.js';
import { toolsAgentProviderBindings } from '@config/tools-agent/index.js';
// #region AI customizations — assistant model provider and manual reader
import { ToolsAssistantAgentRegistration } from '@app/tools/agents/infrastructure/index.js';
import { ToolsAssistantVoiceService } from '@app/tools/assistant-voice/application/index.js';
import { ManualModule } from '@aurora/modules/manual/index.js';
import { toolsAssistantProviderBindings } from '@config/tools-assistant/index.js';
// #endregion
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import {
  ToolsAssistantConversationApiControllers,
  ToolsAssistantConversationApiResolvers,
} from './assistant-conversation/index.js';
import {
  ToolsAssistantUsagePolicyApiControllers,
  ToolsAssistantUsagePolicyApiResolvers,
} from './assistant-usage-policy/index.js';
import {
  ToolsAssistantUsageApiControllers,
  ToolsAssistantUsageApiResolvers,
} from './assistant-usage/index.js';
// #region AI customizations — assistant voice gateway
import { AuthenticationModule } from '@aurora/modules/authentication/index.js';
import { ToolsAssistantVoiceGateways } from './assistant-voice/index.js';
// #endregion
import {
  ToolsAgentActivationApiControllers,
  ToolsAgentActivationApiResolvers,
} from './agent-activation/index.js';
import {
  ToolsAgentBatteryResultApiControllers,
  ToolsAgentBatteryResultApiResolvers,
} from './agent-battery-result/index.js';
import {
  ToolsAgentBatteryRunApiControllers,
  ToolsAgentBatteryRunApiResolvers,
} from './agent-battery-run/index.js';
import { ToolsAgentCaseApiControllers, ToolsAgentCaseApiResolvers } from './agent-case/index.js';
import {
  ToolsAgentCorrectionApiControllers,
  ToolsAgentCorrectionApiResolvers,
} from './agent-correction/index.js';
import { ToolsAgentMajorApiControllers, ToolsAgentMajorApiResolvers } from './agent-major/index.js';
import { ToolsAgentRunApiControllers, ToolsAgentRunApiResolvers } from './agent-run/index.js';
import {
  ToolsAgentVersionApiControllers,
  ToolsAgentVersionApiResolvers,
} from './agent-version/index.js';
import { ToolsAgentApiControllers, ToolsAgentApiResolvers } from './agent/index.js';
import {
  ToolsCustomFieldDefinitionApiControllers,
  ToolsCustomFieldDefinitionApiResolvers,
} from './custom-field-definition/index.js';
import {
  ToolsCustomFieldEntityApiControllers,
  ToolsCustomFieldEntityApiResolvers,
} from './custom-field-entity/index.js';
import {
  ToolsCustomFieldGroupApiControllers,
  ToolsCustomFieldGroupApiResolvers,
} from './custom-field-group/index.js';
import {
  ToolsCustomFieldOptionApiControllers,
  ToolsCustomFieldOptionApiResolvers,
} from './custom-field-option/index.js';
import {
  ToolsFileStorageApiControllers,
  ToolsFileStorageApiResolvers,
} from './file-storage/index.js';
import { ToolsKeyValueApiControllers, ToolsKeyValueApiResolvers } from './key-value/index.js';
import { ToolsMailboxApiControllers, ToolsMailboxApiResolvers } from './mailbox/index.js';
import { ToolsMigrationApiControllers, ToolsMigrationApiResolvers } from './migration/index.js';
import { ToolsProcedureApiControllers, ToolsProcedureApiResolvers } from './procedure/index.js';
import { ToolsTableViewApiControllers, ToolsTableViewApiResolvers } from './table-view/index.js';
import { ToolsSeeder } from './tools.seeder.js';

@Module({
  // The mailbox modules are composition points (HR-PORTS-001): the catalog tests inbound
  // connections through the reading port and looks provider descriptors up by name, without
  // importing a single adapter.
  // ScheduleModule without forRoot: the single registration comes from OAuthModule, always
  // installed with `tools`; the import only declares that the retention @Cron relies on it.
  // ManualModule offers the read port the assistant handler uses (HR-PORTS-001).
  imports: [
    SharedModule,
    MailboxReaderModule,
    FileStorageCatalogProvidersModule,
    MailboxCatalogProvidersModule,
    ScheduleModule,
    ManualModule,
    // #region AI customizations — assistant voice gateway
    // AuthenticationModule: direct import (same pattern as OAuthModule) so the voice gateway can
    // @Inject(HUB_SESSION_MANAGER) and the credential checks for its handshake.
    AuthenticationModule,
    // #endregion
  ],
  controllers: [
    ...ToolsKeyValueApiControllers,
    ...ToolsProcedureApiControllers,
    ...ToolsMigrationApiControllers,
    ...ToolsCustomFieldGroupApiControllers,
    ...ToolsCustomFieldDefinitionApiControllers,
    ...ToolsCustomFieldOptionApiControllers,
    ...ToolsCustomFieldEntityApiControllers,
    ...ToolsMailboxApiControllers,
    ...ToolsAssistantUsagePolicyApiControllers,
    ...ToolsAssistantUsageApiControllers,
    ...ToolsAssistantConversationApiControllers,
    ...ToolsFileStorageApiControllers,
    ...ToolsTableViewApiControllers,
    ...ToolsAgentApiControllers,
    ...ToolsAgentMajorApiControllers,
    ...ToolsAgentVersionApiControllers,
    ...ToolsAgentRunApiControllers,
    ...ToolsAgentCaseApiControllers,
    ...ToolsAgentBatteryRunApiControllers,
    ...ToolsAgentActivationApiControllers,
    ...ToolsAgentCorrectionApiControllers,
    ...ToolsAgentBatteryResultApiControllers,
  ],
  providers: [
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
    ToolsLoadProceduresService,
    ToolsExecuteProcedureService,
    // Migration lifecycle services — registered here alongside procedure services (HR-MODULES-001)
    ToolsLoadMigrationsService,
    ToolsExecuteMigrationService,
    ...ToolsHandlers,
    ...ToolsServices,
    ...ToolsRepositories,
    ...ToolsKeyValueApiResolvers,
    // Manually maintained — zero-leak cross-BC pattern (see skill catalyst-cross-bounded-context-ports).
    // ToolsKeyValueConfigService is registered here (not in SharedModule / BridgesModule) so
    // the adapter can inject it intra-module without a leaky export. Only the adapter is
    // exported; BridgesModule wires the port token via useExisting.
    ToolsKeyValueConfigService,
    ToolsKeyValueConfigAdapter,
    // ToolsKeyValueSeederAdapter wraps ToolsCreateKeyValuesHandler (already provided via
    // ...ToolsHandlers above) for boot-time key-value seeding by consumer BCs.
    ToolsKeyValueSeederAdapter,
    // Seeds the tools.assistant key-values at boot through TOOLS_KEY_VALUE_SEEDER (global bridge).
    ToolsSeeder,
    // Daily purge of the assistant's stored turns.
    ToolsAssistantConversationRetentionService,
    // #region AI customizations — assistant model provider (composition point, HR-PORTS-001)
    ...toolsAssistantProviderBindings,
    ToolsAssistantAgentRegistration,
    ToolsAssistantVoiceService,
    ...ToolsAssistantVoiceGateways,
    // #endregion
    // ToolsCustomFieldDefinitionReaderAdapter implements the open-host
    // IToolsCustomFieldDefinitionReader port, delegating to ToolsCustomFieldDefinitionResolverService
    // (registered below). Zero-leak: only the adapter is exported; BridgesModule wires the port
    // token via useExisting.
    ToolsCustomFieldDefinitionReaderAdapter,
    // ToolsCustomFieldEntityRegistrarAdapter implements the cross-BC
    // IToolsCustomFieldEntityRegistrar port (design.md D5 amendment,
    // remodel-custom-field-group-association). Zero-leak: registered here so
    // it can inject ToolsFindCustomFieldEntityService /
    // ToolsCreateCustomFieldEntityHandler / ToolsUpdateCustomFieldEntityByIdHandler
    // intra-module (already provided via ...ToolsServices/...ToolsHandlers
    // above) without exporting them. Only the adapter is exported;
    // BridgesModule wires the port token via useExisting.
    ToolsCustomFieldEntityRegistrarAdapter,
    // Custom-field definition resolution, the single value validator and the per-entity value
    // repository registry, behind the custom-field adapters. Only the adapters are exported.
    ToolsCustomFieldDefinitionResolverService,
    ToolsCustomFieldValueValidatorService,
    ToolsCustomFieldValueRepositoryRegistryService,
    ToolsCustomFieldValueStoreAdapter,
    // ToolsCustomFieldSeederAdapter wraps the group and definitions create handlers (provided via
    // ...ToolsHandlers above) for boot-time seeding of a custom-field group by consumer BCs.
    ToolsCustomFieldSeederAdapter,
    // Mailbox catalog (zero-leak): the sender service and both adapters of the inbound and
    // outbound ports are registered here and only the adapters are exported; BridgesModule wires
    // the port tokens via useExisting.
    ToolsMailboxSenderService,
    ToolsMailboxInboundAdapter,
    ToolsMailboxSenderAdapter,
    // File storage catalog (zero-leak): same shape as the mailbox sender above.
    ToolsFileStorageConnectionTestService,
    ToolsFileStorageWriterService,
    ToolsFileStorageWriterAdapter,
    // Agent manager (zero-leak): consumers declare their agents through the registrar adapter.
    ToolsAgentMonthUsageService,
    ToolsAgentRegistryService,
    ToolsAgentRegistrarAdapter,
    ToolsAgentCaseService,
    ToolsAgentFinalValuesService,
    ToolsAgentBatteryService,
    ToolsAgentRunnerService,
    ToolsAgentStateService,
    ToolsAgentRunnerAdapter,
    ToolsAgentVersionLockService,
    ToolsLoadAgentsService,
    ...toolsAgentProviderBindings,
    ...ToolsProcedureApiResolvers,
    ...ToolsMigrationApiResolvers,
    ...ToolsCustomFieldGroupApiResolvers,
    ...ToolsCustomFieldDefinitionApiResolvers,
    ...ToolsCustomFieldOptionApiResolvers,
    ...ToolsCustomFieldEntityApiResolvers,
    ...ToolsMailboxApiResolvers,
    ...ToolsAssistantUsagePolicyApiResolvers,
    ...ToolsAssistantUsageApiResolvers,
    ...ToolsAssistantConversationApiResolvers,
    ...ToolsFileStorageApiResolvers,
    ...ToolsTableViewApiResolvers,
    ...ToolsAgentApiResolvers,
    ...ToolsAgentMajorApiResolvers,
    ...ToolsAgentVersionApiResolvers,
    ...ToolsAgentRunApiResolvers,
    ...ToolsAgentCaseApiResolvers,
    ...ToolsAgentBatteryRunApiResolvers,
    ...ToolsAgentActivationApiResolvers,
    ...ToolsAgentCorrectionApiResolvers,
    ...ToolsAgentBatteryResultApiResolvers,
  ],
  exports: [
    ToolsKeyValueConfigAdapter,
    ToolsKeyValueSeederAdapter,
    ToolsCustomFieldDefinitionReaderAdapter,
    ToolsCustomFieldEntityRegistrarAdapter,
    ToolsCustomFieldValueStoreAdapter,
    ToolsCustomFieldSeederAdapter,
    ToolsMailboxInboundAdapter,
    ToolsMailboxSenderAdapter,
    ToolsFileStorageWriterAdapter,
    ToolsAgentRegistrarAdapter,
    ToolsAgentRunnerAdapter,
  ],
})
export class ToolsModule {}
