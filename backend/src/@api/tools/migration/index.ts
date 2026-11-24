/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
// 1 - export DTOs
export { ToolsCreateMigrationDto } from './dto/tools-create-migration.dto.js';
export { ToolsMigrationDto } from './dto/tools-migration.dto.js';
export { ToolsUpdateMigrationByIdDto } from './dto/tools-update-migration-by-id.dto.js';
export { ToolsUpdateMigrationsDto } from './dto/tools-update-migrations.dto.js';

// 2 - export controllers
export {
  ToolsDeleteMigrationByIdController,
  ToolsDeleteMigrationsController,
  ToolsDownScriptMigrationController,
  ToolsFindMigrationByIdController,
  ToolsFindMigrationController,
  ToolsGetMigrationsController,
  ToolsPaginateMigrationsController,
  ToolsRunScriptsMigrationController,
  ToolsUpdateMigrationByIdController,
  ToolsUpdateMigrationsController,
  ToolsUpScriptMigrationController,
};

// 3 - export resolvers
export {
  ToolsDeleteMigrationByIdResolver,
  ToolsDeleteMigrationsResolver,
  ToolsDownScriptMigrationResolver,
  ToolsFindMigrationByIdResolver,
  ToolsFindMigrationResolver,
  ToolsGetMigrationsResolver,
  ToolsPaginateMigrationsResolver,
  ToolsRunScriptsMigrationResolver,
  ToolsUpdateMigrationByIdResolver,
  ToolsUpdateMigrationsResolver,
  ToolsUpScriptMigrationResolver,
};

// 4 - import controllers
import { ToolsDeleteMigrationByIdController } from './controllers/tools-delete-migration-by-id.controller.js';
import { ToolsDeleteMigrationsController } from './controllers/tools-delete-migrations.controller.js';
import { ToolsDownScriptMigrationController } from './controllers/tools-down-script-migration.controller.js';
import { ToolsFindMigrationByIdController } from './controllers/tools-find-migration-by-id.controller.js';
import { ToolsFindMigrationController } from './controllers/tools-find-migration.controller.js';
import { ToolsGetMigrationsController } from './controllers/tools-get-migrations.controller.js';
import { ToolsPaginateMigrationsController } from './controllers/tools-paginate-migrations.controller.js';
import { ToolsRunScriptsMigrationController } from './controllers/tools-run-scripts-migration.controller.js';
import { ToolsUpScriptMigrationController } from './controllers/tools-up-script-migration.controller.js';
import { ToolsUpdateMigrationByIdController } from './controllers/tools-update-migration-by-id.controller.js';
import { ToolsUpdateMigrationsController } from './controllers/tools-update-migrations.controller.js';

// 5 - import resolvers
import { ToolsDeleteMigrationByIdResolver } from './resolvers/tools-delete-migration-by-id.resolver.js';
import { ToolsDeleteMigrationsResolver } from './resolvers/tools-delete-migrations.resolver.js';
import { ToolsDownScriptMigrationResolver } from './resolvers/tools-down-script-migration.resolver.js';
import { ToolsFindMigrationByIdResolver } from './resolvers/tools-find-migration-by-id.resolver.js';
import { ToolsFindMigrationResolver } from './resolvers/tools-find-migration.resolver.js';
import { ToolsGetMigrationsResolver } from './resolvers/tools-get-migrations.resolver.js';
import { ToolsPaginateMigrationsResolver } from './resolvers/tools-paginate-migrations.resolver.js';
import { ToolsRunScriptsMigrationResolver } from './resolvers/tools-run-scripts-migration.resolver.js';
import { ToolsUpScriptMigrationResolver } from './resolvers/tools-up-script-migration.resolver.js';
import { ToolsUpdateMigrationByIdResolver } from './resolvers/tools-update-migration-by-id.resolver.js';
import { ToolsUpdateMigrationsResolver } from './resolvers/tools-update-migrations.resolver.js';

export const ToolsMigrationApiControllers = [
  ToolsPaginateMigrationsController,
  ToolsGetMigrationsController,
  ToolsFindMigrationByIdController,
  ToolsFindMigrationController,
  ToolsUpdateMigrationByIdController,
  ToolsUpdateMigrationsController,
  ToolsDeleteMigrationByIdController,
  ToolsDeleteMigrationsController,
  ToolsUpScriptMigrationController,
  ToolsDownScriptMigrationController,
  ToolsRunScriptsMigrationController,
];

export const ToolsMigrationApiResolvers = [
  ToolsPaginateMigrationsResolver,
  ToolsGetMigrationsResolver,
  ToolsFindMigrationByIdResolver,
  ToolsFindMigrationResolver,
  ToolsUpdateMigrationByIdResolver,
  ToolsUpdateMigrationsResolver,
  ToolsDeleteMigrationByIdResolver,
  ToolsDeleteMigrationsResolver,
  ToolsUpScriptMigrationResolver,
  ToolsDownScriptMigrationResolver,
  ToolsRunScriptsMigrationResolver,
];
