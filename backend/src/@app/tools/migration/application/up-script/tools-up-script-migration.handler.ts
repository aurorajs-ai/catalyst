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

    // Step 3 — fetch the raw model instance so executeDdl can update flags inside the tx
    const modelInstance = await this.migrationModel.findOne({ where: { id: migration.id } });

    if (!modelInstance) {
      throw new NotFoundException(`ToolsMigration model row with id: ${migration.id}, not found`);
    }

    // Step 4 — deploy inside a transaction; errors propagate as HttpException (D4/D5)
    await this.executeMigrationService.executeDdl({
      ddl: migration.upScript,
      migrationName: migration.name,
      migrationModel: modelInstance,
      // isActive is user-controlled opt-in (for run-scripts) — install must not touch it (D5)
      flagUpdates: {
        isExecuted: true,
        executedAt: new Date(),
      },
    });

    return true;
  }
}
// #endregion
