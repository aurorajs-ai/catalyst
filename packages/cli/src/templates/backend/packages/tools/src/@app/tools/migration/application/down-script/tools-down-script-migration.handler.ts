/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsUpdateMigrationByIdInput } from '@api/graphql.js';
import { ToolsUpdateMigrationByIdDto } from '@api/tools/migration/index.js';
import { ToolsFindMigrationByIdService } from '@app/tools/migration/application/find/tools-find-migration-by-id.service.js';
import { ToolsExecuteMigrationService } from '@app/tools/migration/shared/services/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';

// #region AI customizations
/**
 * ToolsDownScriptMigrationHandler
 *
 * Reverts a migration by executing its down-script DDL inside a single Postgres
 * transaction.
 *
 * Business rules (D5):
 *  - Sets isExecuted=false, executedAt=null.
 *  - Does NOT touch isActive — isActive is user-controlled.
 *  - Surfaces DDL execution errors via the Aurora error pipeline (HttpException).
 *
 * Security: the DDL comes from git-tracked .sql files (loaded by the seeder),
 * not from user input (D3). No catalog introspection (D1).
 */
@Injectable()
export class ToolsDownScriptMigrationHandler {
  constructor(
    private readonly findMigrationByIdService: ToolsFindMigrationByIdService,
    private readonly executeMigrationService: ToolsExecuteMigrationService,
  ) {}

  async main(
    payload: ToolsUpdateMigrationByIdInput | ToolsUpdateMigrationByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // Step 1 — resolve the target migration by id
    const migration = await this.findMigrationByIdService.main(payload.id, constraint, handlerMeta);

    if (!migration) {
      throw new NotFoundException(`ToolsMigration with id: ${payload.id}, not found`);
    }

    // Step 2 — validate the down-script is present
    if (!migration.downScript) {
      throw new HttpException(
        {
          message: `No downScript defined for migration "${migration.name}"`,
          translation: 'tools.error.migrationDownScriptMissing',
          params: { name: migration.name },
        },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    // Step 3 — revert inside a transaction; errors propagate as HttpException (D4/D5).
    // Drizzle port: parameterized UPDATE by id inside the service — no live
    // model instance to fetch first.
    await this.executeMigrationService.executeDdl({
      ddl: migration.downScript,
      migrationId: migration.id,
      migrationName: migration.name,
      // isActive is user-controlled opt-in — uninstall must not touch it (D5)
      flagUpdates: {
        isExecuted: false,
        executedAt: null,
      },
    });

    return true;
  }
}
// #endregion
