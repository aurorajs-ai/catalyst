/**
 * @aurora-catalyst-generated
 * @source cliter/tools
 */
import { ToolsHandlers, ToolsRepositories, ToolsServices } from '@app/tools/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import {
  ToolsExecuteMigrationService,
  ToolsLoadMigrationsService,
} from '@app/tools/migration/shared/services/index.js';
import {
  ToolsExecuteProcedureService,
  ToolsLoadProceduresService,
} from '@app/tools/procedure/shared/services/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { ToolsCustomFieldEntityRegistrarAdapter } from '@bridges/tools/custom-field-entity/adapters/index.js';
import { ToolsCustomFieldDefinitionReaderAdapter } from '@bridges/tools/custom-field/adapters/index.js';
import {
  ToolsKeyValueConfigAdapter,
  ToolsKeyValueSeederAdapter,
} from '@bridges/tools/key-value/adapters/index.js';
import {
  ToolsStateMachineReaderAdapter,
  ToolsStateMachineRegistrarAdapter,
  ToolsStateMachineTransitionerAdapter,
} from '@bridges/tools/state-machine/adapters/index.js';
import { Module } from '@nestjs/common';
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
import { ToolsKeyValueApiControllers, ToolsKeyValueApiResolvers } from './key-value/index.js';
import { ToolsMigrationApiControllers, ToolsMigrationApiResolvers } from './migration/index.js';
import { ToolsProcedureApiControllers, ToolsProcedureApiResolvers } from './procedure/index.js';
import {
  ToolsStateMachineCategoryApiControllers,
  ToolsStateMachineCategoryApiResolvers,
} from './state-machine-category/index.js';
import {
  ToolsStateMachineHistoryApiControllers,
  ToolsStateMachineHistoryApiResolvers,
} from './state-machine-history/index.js';
import {
  ToolsStateMachineMachineApiControllers,
  ToolsStateMachineMachineApiResolvers,
} from './state-machine-machine/index.js';
import {
  ToolsStateMachineStateApiControllers,
  ToolsStateMachineStateApiResolvers,
} from './state-machine-state/index.js';
import {
  ToolsStateMachineTransitionRoleApiControllers,
  ToolsStateMachineTransitionRoleApiResolvers,
} from './state-machine-transition-role/index.js';
import {
  ToolsStateMachineTransitionApiControllers,
  ToolsStateMachineTransitionApiResolvers,
} from './state-machine-transition/index.js';
import { ToolsSeeder } from './tools.seeder.js';

@Module({
  imports: [SharedModule],
  controllers: [
    ...ToolsKeyValueApiControllers,
    ...ToolsProcedureApiControllers,
    ...ToolsMigrationApiControllers,
    ...ToolsCustomFieldGroupApiControllers,
    ...ToolsCustomFieldDefinitionApiControllers,
    ...ToolsCustomFieldOptionApiControllers,
    ...ToolsCustomFieldEntityApiControllers,
    ...ToolsStateMachineMachineApiControllers,
    ...ToolsStateMachineCategoryApiControllers,
    ...ToolsStateMachineStateApiControllers,
    ...ToolsStateMachineTransitionApiControllers,
    ...ToolsStateMachineTransitionRoleApiControllers,
    ...ToolsStateMachineHistoryApiControllers,
  ],
  providers: [
    ToolsSeeder,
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
    // ToolsCustomFieldDefinitionReaderAdapter implements the open-host
    // IToolsCustomFieldDefinitionReader port (design.md D1). Zero-leak: registered here so it can inject
    // ToolsFindCustomFieldDefinitionByIdService / ToolsFindCustomFieldGroupService /
    // ToolsGetCustomFieldGroupsService intra-module (already provided via ...ToolsServices
    // above) without exporting them. Only the adapter is exported; BridgesModule wires the
    // port token via useExisting.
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
    // The three state-machine adapters implement the open-host IToolsStateMachine{Registrar,
    // Transitioner,Reader} ports (add-configurable-state-machine, design.md D3). Zero-leak:
    // registered here so they inject the generated state-machine services intra-module without
    // exporting them. Only the adapters are exported; BridgesModule wires the port tokens via
    // useExisting.
    ToolsStateMachineRegistrarAdapter,
    ToolsStateMachineTransitionerAdapter,
    ToolsStateMachineReaderAdapter,
    ...ToolsProcedureApiResolvers,
    ...ToolsMigrationApiResolvers,
    ...ToolsCustomFieldGroupApiResolvers,
    ...ToolsCustomFieldDefinitionApiResolvers,
    ...ToolsCustomFieldOptionApiResolvers,
    ...ToolsCustomFieldEntityApiResolvers,
    ...ToolsStateMachineMachineApiResolvers,
    ...ToolsStateMachineCategoryApiResolvers,
    ...ToolsStateMachineStateApiResolvers,
    ...ToolsStateMachineTransitionApiResolvers,
    ...ToolsStateMachineTransitionRoleApiResolvers,
    ...ToolsStateMachineHistoryApiResolvers,
  ],
  exports: [
    ToolsKeyValueConfigAdapter,
    ToolsKeyValueSeederAdapter,
    ToolsCustomFieldDefinitionReaderAdapter,
    ToolsCustomFieldEntityRegistrarAdapter,
    ToolsStateMachineRegistrarAdapter,
    ToolsStateMachineTransitionerAdapter,
    ToolsStateMachineReaderAdapter,
  ],
})
export class ToolsModule {}
