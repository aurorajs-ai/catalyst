/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { ToolsDrizzleMigrationRepository } from './infrastructure/drizzle/tools-drizzle-migration.repository.js';
export { toolsMigrationTable } from './infrastructure/drizzle/tools-drizzle-migration.schema.js';

// 3 - import services
import { ToolsCreateMigrationService } from './application/create/tools-create-migration.service.js';
import { ToolsCreateMigrationsService } from './application/create/tools-create-migrations.service.js';
import { ToolsDeleteMigrationByIdService } from './application/delete/tools-delete-migration-by-id.service.js';
import { ToolsDeleteMigrationsService } from './application/delete/tools-delete-migrations.service.js';
import { ToolsFindMigrationByIdService } from './application/find/tools-find-migration-by-id.service.js';
import { ToolsFindMigrationService } from './application/find/tools-find-migration.service.js';
import { ToolsGetMigrationsService } from './application/get/tools-get-migrations.service.js';
import { ToolsPaginateMigrationsService } from './application/paginate/tools-paginate-migrations.service.js';
import { ToolsUpdateMigrationByIdService } from './application/update/tools-update-migration-by-id.service.js';
import { ToolsUpdateMigrationsService } from './application/update/tools-update-migrations.service.js';

// 4 - import handlers
import { ToolsCreateMigrationHandler } from './application/create/tools-create-migration.handler.js';
import { ToolsCreateMigrationsHandler } from './application/create/tools-create-migrations.handler.js';
import { ToolsDeleteMigrationByIdHandler } from './application/delete/tools-delete-migration-by-id.handler.js';
import { ToolsDeleteMigrationsHandler } from './application/delete/tools-delete-migrations.handler.js';
import { ToolsDownScriptMigrationHandler } from './application/down-script/tools-down-script-migration.handler.js';
import { ToolsFindMigrationByIdHandler } from './application/find/tools-find-migration-by-id.handler.js';
import { ToolsFindMigrationHandler } from './application/find/tools-find-migration.handler.js';
import { ToolsGetMigrationsHandler } from './application/get/tools-get-migrations.handler.js';
import { ToolsPaginateMigrationsHandler } from './application/paginate/tools-paginate-migrations.handler.js';
import { ToolsRunScriptsMigrationHandler } from './application/run-scripts/tools-run-scripts-migration.handler.js';
import { ToolsUpScriptMigrationHandler } from './application/up-script/tools-up-script-migration.handler.js';
import { ToolsUpdateMigrationByIdHandler } from './application/update/tools-update-migration-by-id.handler.js';
import { ToolsUpdateMigrationsHandler } from './application/update/tools-update-migrations.handler.js';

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
// 5 - export services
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

// 6 - export handlers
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

