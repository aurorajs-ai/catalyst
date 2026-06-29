/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { ToolsMigrationModel } from './infrastructure/sequelize/tools-sequelize-migration.model';
export { ToolsSequelizeMigrationRepository } from './infrastructure/sequelize/tools-sequelize-migration.repository';

// 3 - export services
export {
  ToolsCreateMigrationService,
  ToolsCreateMigrationsService,
  ToolsDeleteMigrationByIdService,
  ToolsDeleteMigrationsService,
  ToolsFindMigrationByIdService,
  ToolsFindMigrationService,
  ToolsGetMigrationsService,
  ToolsPaginateMigrationsService,
  ToolsUpdateMigrationByIdService,
  ToolsUpdateMigrationsService,
};

// 4 - export handlers
export {
  ToolsCreateMigrationHandler,
  ToolsCreateMigrationsHandler,
  ToolsDeleteMigrationByIdHandler,
  ToolsDeleteMigrationsHandler,
  ToolsDownScriptMigrationHandler,
  ToolsFindMigrationByIdHandler,
  ToolsFindMigrationHandler,
  ToolsGetMigrationsHandler,
  ToolsPaginateMigrationsHandler,
  ToolsRunScriptsMigrationHandler,
  ToolsUpdateMigrationByIdHandler,
  ToolsUpdateMigrationsHandler,
  ToolsUpScriptMigrationHandler,
};

// 5 - import services
import { ToolsCreateMigrationService } from './application/create/tools-create-migration.service';
import { ToolsCreateMigrationsService } from './application/create/tools-create-migrations.service';
import { ToolsDeleteMigrationByIdService } from './application/delete/tools-delete-migration-by-id.service';
import { ToolsDeleteMigrationsService } from './application/delete/tools-delete-migrations.service';
import { ToolsFindMigrationByIdService } from './application/find/tools-find-migration-by-id.service';
import { ToolsFindMigrationService } from './application/find/tools-find-migration.service';
import { ToolsGetMigrationsService } from './application/get/tools-get-migrations.service';
import { ToolsPaginateMigrationsService } from './application/paginate/tools-paginate-migrations.service';
import { ToolsUpdateMigrationByIdService } from './application/update/tools-update-migration-by-id.service';
import { ToolsUpdateMigrationsService } from './application/update/tools-update-migrations.service';

// 6 - import handlers
import { ToolsCreateMigrationHandler } from './application/create/tools-create-migration.handler';
import { ToolsCreateMigrationsHandler } from './application/create/tools-create-migrations.handler';
import { ToolsDeleteMigrationByIdHandler } from './application/delete/tools-delete-migration-by-id.handler';
import { ToolsDeleteMigrationsHandler } from './application/delete/tools-delete-migrations.handler';
import { ToolsDownScriptMigrationHandler } from './application/down-script/tools-down-script-migration.handler';
import { ToolsFindMigrationByIdHandler } from './application/find/tools-find-migration-by-id.handler';
import { ToolsFindMigrationHandler } from './application/find/tools-find-migration.handler';
import { ToolsGetMigrationsHandler } from './application/get/tools-get-migrations.handler';
import { ToolsPaginateMigrationsHandler } from './application/paginate/tools-paginate-migrations.handler';
import { ToolsRunScriptsMigrationHandler } from './application/run-scripts/tools-run-scripts-migration.handler';
import { ToolsUpScriptMigrationHandler } from './application/up-script/tools-up-script-migration.handler';
import { ToolsUpdateMigrationByIdHandler } from './application/update/tools-update-migration-by-id.handler';
import { ToolsUpdateMigrationsHandler } from './application/update/tools-update-migrations.handler';

export const ToolsMigrationHandlers = [
  ToolsPaginateMigrationsHandler,
  ToolsGetMigrationsHandler,
  ToolsFindMigrationByIdHandler,
  ToolsFindMigrationHandler,
  ToolsUpdateMigrationByIdHandler,
  ToolsUpdateMigrationsHandler,
  ToolsDeleteMigrationByIdHandler,
  ToolsDeleteMigrationsHandler,
  ToolsUpScriptMigrationHandler,
  ToolsDownScriptMigrationHandler,
  ToolsRunScriptsMigrationHandler,
];

export const ToolsMigrationServices = [
  ToolsPaginateMigrationsService,
  ToolsGetMigrationsService,
  ToolsFindMigrationService,
  ToolsFindMigrationByIdService,
  ToolsUpdateMigrationByIdService,
  ToolsUpdateMigrationsService,
  ToolsDeleteMigrationByIdService,
  ToolsDeleteMigrationsService,
];
