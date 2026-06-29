/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import { ToolsUpdateMigrationByIdInput } from '@api/graphql';
import { ToolsUpdateMigrationByIdDto } from '@api/tools/migration';
import { ToolsFindMigrationByIdService } from '@app/tools/migration';
import { ToolsMigrationModel } from '@app/tools/migration/infrastructure/sequelize/tools-sequelize-migration.model';
import { ToolsExecuteMigrationService } from '@app/tools/migration/shared/services';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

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
    @InjectModel(ToolsMigrationModel)
    private readonly migrationModel: typeof ToolsMigrationModel,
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

    // Step 3 — fetch the raw model instance so executeDdl can update flags inside the tx
    const modelInstance = await this.migrationModel.findOne({ where: { id: migration.id } });

    if (!modelInstance) {
      throw new NotFoundException(`ToolsMigration model row with id: ${migration.id}, not found`);
    }

    // Step 4 — revert inside a transaction; errors propagate as HttpException (D4/D5)
    await this.executeMigrationService.executeDdl({
      ddl: migration.downScript,
      migrationName: migration.name,
      migrationModel: modelInstance,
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
