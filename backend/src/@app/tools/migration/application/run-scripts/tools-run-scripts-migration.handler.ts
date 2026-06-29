/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import { ToolsUpdateMigrationByIdInput } from '@api/graphql';
import { ToolsUpdateMigrationByIdDto } from '@api/tools/migration';
import { ToolsGetMigrationsService } from '@app/tools/migration';
import { ToolsMigrationModel } from '@app/tools/migration/infrastructure/sequelize/tools-sequelize-migration.model';
import { ToolsExecuteMigrationService } from '@app/tools/migration/shared/services';
import { HandlerMeta, Operator, QueryStatement } from '@aurorajs.dev/core-back';
import { HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Sequelize, Transaction } from 'sequelize';

// #region AI customizations
/**
 * ToolsRunScriptsMigrationHandler
 *
 * Deploys ALL pending migrations in ONE all-or-nothing Postgres transaction.
 *
 * "Pending" definition (D2/D5):
 *  - isActive=true (user opted-in) AND isExecuted=false (not yet applied).
 *  - Ordered by executionOrder ASC — purely correlative, NO version gate (D2).
 *  - The legacy SUBSTRING(version FROM 2) gate is GONE.
 *
 * All-or-nothing (D4): a single Sequelize transaction wraps all DDL executions.
 * If any DDL fails, Postgres rolls back the entire batch — no partial state.
 *
 * Security: the DDL comes from git-tracked .sql files. No catalog introspection (D1).
 * Canonical Operator enum used in the WHERE clause — no raw {id:[...]} (D4).
 */
@Injectable()
export class ToolsRunScriptsMigrationHandler {
  constructor(
    private readonly getMigrationsService: ToolsGetMigrationsService,
    @InjectModel(ToolsMigrationModel)
    private readonly migrationModel: typeof ToolsMigrationModel,
    private readonly executeMigrationService: ToolsExecuteMigrationService,
    @InjectConnection()
    private readonly sequelize: Sequelize,
  ) {}

  async main(
    _payload: ToolsUpdateMigrationByIdInput | ToolsUpdateMigrationByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // Step 1 — fetch active pending migrations, ordered by executionOrder ASC.
    // Canonical Aurora QueryStatement: Operator enum as computed keys (never string literals),
    // field equality as { fieldName: value } — never the old {column, operator, value} shape.
    // WHERE isActive=true AND isExecuted=false ORDER BY executionOrder ASC (D2/D4/D5)
    const pendingQuery: QueryStatement = {
      where: {
        [Operator.and]: [{ isActive: true }, { isExecuted: false }],
      },
      order: [['executionOrder', 'ASC']],
    };

    const pendingMigrations = await this.getMigrationsService.main(
      pendingQuery,
      constraint,
      handlerMeta,
    );

    if (!pendingMigrations || pendingMigrations.length === 0) {
      return true;
    }

    // Step 2 — fetch raw model instances for flag updates inside the transaction
    const targetIds = pendingMigrations.map((m) => m.id);
    const modelInstances = await this.migrationModel.findAll({
      where: { id: targetIds },
    });
    const instanceById = new Map(modelInstances.map((m) => [m.id, m]));

    // Step 3 — deploy all pending migrations in ONE all-or-nothing transaction (D4)
    await this.sequelize.transaction(async (t: Transaction) => {
      for (const migration of pendingMigrations) {
        const modelInstance = instanceById.get(migration.id);

        // Model row missing — data integrity violation; abort the entire batch.
        if (!modelInstance) {
          throw new NotFoundException(
            `ToolsMigration model row with id: ${migration.id}, not found`,
          );
        }

        // Active+pending migration with no upScript — fail the batch with feedback.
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

        await this.executeMigrationService.executeDdl({
          ddl: migration.upScript,
          migrationName: migration.name,
          migrationModel: modelInstance,
          transaction: t,
          // isActive is user-controlled — run-scripts must not touch it (D5)
          flagUpdates: {
            isExecuted: true,
            executedAt: new Date(),
          },
        });
      }
    });

    return true;
  }
}
// #endregion
