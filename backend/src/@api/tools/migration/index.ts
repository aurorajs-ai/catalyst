/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
// 1 - export DTOs
export { ToolsCreateMigrationDto } from './dto/tools-create-migration.dto';
export { ToolsMigrationDto } from './dto/tools-migration.dto';
export { ToolsUpdateMigrationByIdDto } from './dto/tools-update-migration-by-id.dto';
export { ToolsUpdateMigrationsDto } from './dto/tools-update-migrations.dto';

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
import { ToolsDeleteMigrationByIdController } from './controllers/tools-delete-migration-by-id.controller';
import { ToolsDeleteMigrationsController } from './controllers/tools-delete-migrations.controller';
import { ToolsDownScriptMigrationController } from './controllers/tools-down-script-migration.controller';
import { ToolsFindMigrationByIdController } from './controllers/tools-find-migration-by-id.controller';
import { ToolsFindMigrationController } from './controllers/tools-find-migration.controller';
import { ToolsGetMigrationsController } from './controllers/tools-get-migrations.controller';
import { ToolsPaginateMigrationsController } from './controllers/tools-paginate-migrations.controller';
import { ToolsRunScriptsMigrationController } from './controllers/tools-run-scripts-migration.controller';
import { ToolsUpScriptMigrationController } from './controllers/tools-up-script-migration.controller';
import { ToolsUpdateMigrationByIdController } from './controllers/tools-update-migration-by-id.controller';
import { ToolsUpdateMigrationsController } from './controllers/tools-update-migrations.controller';

// 5 - import resolvers
import { ToolsDeleteMigrationByIdResolver } from './resolvers/tools-delete-migration-by-id.resolver';
import { ToolsDeleteMigrationsResolver } from './resolvers/tools-delete-migrations.resolver';
import { ToolsDownScriptMigrationResolver } from './resolvers/tools-down-script-migration.resolver';
import { ToolsFindMigrationByIdResolver } from './resolvers/tools-find-migration-by-id.resolver';
import { ToolsFindMigrationResolver } from './resolvers/tools-find-migration.resolver';
import { ToolsGetMigrationsResolver } from './resolvers/tools-get-migrations.resolver';
import { ToolsPaginateMigrationsResolver } from './resolvers/tools-paginate-migrations.resolver';
import { ToolsRunScriptsMigrationResolver } from './resolvers/tools-run-scripts-migration.resolver';
import { ToolsUpScriptMigrationResolver } from './resolvers/tools-up-script-migration.resolver';
import { ToolsUpdateMigrationByIdResolver } from './resolvers/tools-update-migration-by-id.resolver';
import { ToolsUpdateMigrationsResolver } from './resolvers/tools-update-migrations.resolver';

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
