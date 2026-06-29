/**
 * @aurora-catalyst-generated
 * @source cliter/tools
 */
import { ToolsHandlers, ToolsModels, ToolsRepositories, ToolsServices } from '@app/tools';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services';
import {
  ToolsExecuteMigrationService,
  ToolsLoadMigrationsService,
} from '@app/tools/migration/shared/services';
import {
  ToolsExecuteProcedureService,
  ToolsLoadProceduresService,
} from '@app/tools/procedure/shared/services';
import { SharedModule } from '@aurora/shared.module';
import { ToolsKeyValueConfigAdapter } from '@bridges/tools/key-value/adapters';
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ToolsKeyValueApiControllers, ToolsKeyValueApiResolvers } from './key-value';
import { ToolsMigrationApiControllers, ToolsMigrationApiResolvers } from './migration';
import { ToolsProcedureApiControllers, ToolsProcedureApiResolvers } from './procedure';
import { ToolsSeeder } from './tools.seeder';

@Module({
  imports: [SharedModule, SequelizeModule.forFeature([...ToolsModels])],
  controllers: [
    ...ToolsKeyValueApiControllers,
    ...ToolsProcedureApiControllers,
    ...ToolsMigrationApiControllers,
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
    ...ToolsProcedureApiResolvers,
    ...ToolsMigrationApiResolvers,
  ],
  exports: [ToolsKeyValueConfigAdapter],
})
export class ToolsModule {}
