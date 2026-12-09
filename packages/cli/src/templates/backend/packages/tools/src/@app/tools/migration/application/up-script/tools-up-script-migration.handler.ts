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
 * ToolsUpScriptMigrationHandler
 *
 * Installs a migration by executing its up-script DDL inside a single Postgres
 * transaction.
 *
 * Business rules (D5):
 *  - Sets isExecuted=true, executedAt=now().
 *  - Does NOT touch isActive — isActive is user-controlled opt-in for run-scripts.
 *  - Surfaces DDL execution errors via the Aurora error pipeline (HttpException).
 *
 * Security: the DDL comes from git-tracked .sql files (loaded by the seeder),
 * not from user input (D3). No catalog introspection (D1).
 */
@Injectable()
export class ToolsUpScriptMigrationHandler {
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

    // Step 2 — validate the up-script is present
    if (!migration.upScript) {
      throw new HttpException(
        {
          message: `No upScript defined for migration "${migration.name}"`,
          translation: 'tools.error.migrationUpScriptMissing',
          params: { name: migration.name },
        },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    // Step 3 — deploy inside a transaction; errors propagate as HttpException (D4/D5).
    // Drizzle port: parameterized UPDATE by id inside the service — no live
    // model instance to fetch first.
    await this.executeMigrationService.executeDdl({
      ddl: migration.upScript,
      migrationId: migration.id,
      migrationName: migration.name,
      // isActive is user-controlled opt-in (for run-scripts) — install must not touch it (D5)
      flagUpdates: {
        isExecuted: true,
        executedAt: new Date().toISOString(),
      },
    });

    return true;
  }
}
// #endregion
