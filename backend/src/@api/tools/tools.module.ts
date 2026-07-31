/**
 * @aurora-catalyst-generated
 * @source cliter/tools
 */
import { ToolsHandlers, ToolsRepositories, ToolsServices } from '@app/tools';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services';
import {
  ToolsExecuteMigrationService,
  ToolsLoadMigrationsService,
} from '@app/tools/migration/shared/services';
import {
  ToolsExecuteProcedureService,
  ToolsLoadProceduresService,
} from '@app/tools/procedure/shared/services';
import { ToolsCustomFieldI18nService } from '@app/tools/shared/services';
import { SharedModule } from '@aurora/shared.module';
import { ToolsCustomFieldEntityRegistrarAdapter } from '@bridges/tools/custom-field-entity/adapters';
import { ToolsCustomFieldDefinitionReaderAdapter } from '@bridges/tools/custom-field/adapters';
import {
  ToolsKeyValueConfigAdapter,
  ToolsKeyValueSeederAdapter,
} from '@bridges/tools/key-value/adapters';
import { Module } from '@nestjs/common';
import {
  ToolsCustomFieldDefinitionApiControllers,
  ToolsCustomFieldDefinitionApiResolvers,
} from './custom-field-definition';
import {
  ToolsCustomFieldEntityApiControllers,
  ToolsCustomFieldEntityApiResolvers,
} from './custom-field-entity';
import {
  ToolsCustomFieldGroupApiControllers,
  ToolsCustomFieldGroupApiResolvers,
} from './custom-field-group';
import {
  ToolsCustomFieldOptionApiControllers,
  ToolsCustomFieldOptionApiResolvers,
} from './custom-field-option';
import { ToolsKeyValueApiControllers, ToolsKeyValueApiResolvers } from './key-value';
import { ToolsMigrationApiControllers, ToolsMigrationApiResolvers } from './migration';
import { ToolsProcedureApiControllers, ToolsProcedureApiResolvers } from './procedure';
import { ToolsSeeder } from './tools.seeder';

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
  ],
  providers: [
    ToolsSeeder,
    ToolsLoadProceduresService,
    ToolsExecuteProcedureService,
    // Migration lifecycle services — registered here alongside procedure services (HR-MODULES-001)
    ToolsLoadMigrationsService,
    ToolsExecuteMigrationService,
    // Manually maintained — shared i18n-of-data helper (design.md D3) consumed by the
    // custom-field-group/-definition/-option create/update handlers. Injects the upstream
    // CoreGetLangsService directly (SharedModule, imported above); not a cross-BC port.
    ToolsCustomFieldI18nService,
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
    ...ToolsProcedureApiResolvers,
    ...ToolsMigrationApiResolvers,
    ...ToolsCustomFieldGroupApiResolvers,
    ...ToolsCustomFieldDefinitionApiResolvers,
    ...ToolsCustomFieldOptionApiResolvers,
    ...ToolsCustomFieldEntityApiResolvers,
  ],
  exports: [
    ToolsKeyValueConfigAdapter,
    ToolsKeyValueSeederAdapter,
    ToolsCustomFieldDefinitionReaderAdapter,
    ToolsCustomFieldEntityRegistrarAdapter,
  ],
})
export class ToolsModule {}
