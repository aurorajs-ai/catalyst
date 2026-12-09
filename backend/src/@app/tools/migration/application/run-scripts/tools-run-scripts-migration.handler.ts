/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { ToolsUpdateMigrationByIdInput } from '@api/graphql.js';
import { ToolsUpdateMigrationByIdDto } from '@api/tools/migration/index.js';
import { ToolsGetMigrationsService } from '@app/tools/migration/application/get/tools-get-migrations.service.js';
import { ToolsExecuteMigrationService } from '@app/tools/migration/shared/services/index.js';
import { DrizzleRawSqlConnection } from '@app/tools/shared/index.js';
import { DRIZZLE_CONNECTION, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';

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
 * All-or-nothing (D4): ONE Drizzle transaction wraps all DDL executions.
 * If any DDL fails, Postgres rolls back the entire batch — no partial state.
 *
 * Security: the DDL comes from git-tracked .sql files. No catalog introspection (D1).
 * Canonical Operator enum used in the WHERE clause — no raw {id:[...]} (D4).
 */
@Injectable()
export class ToolsRunScriptsMigrationHandler {
  constructor(
    private readonly getMigrationsService: ToolsGetMigrationsService,
    private readonly executeMigrationService: ToolsExecuteMigrationService,
    @Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleRawSqlConnection,
  ) {}

  async main(
    _payload: ToolsUpdateMigrationByIdInput | ToolsUpdateMigrationByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // Step 1 — fetch active pending migrations, ordered by executionOrder ASC.
    // Canonical Aurora Query DSL: `and`/`or` as plain string keys (never `[Operator.and]`
    // computed brackets), every comparison as an operator OBJECT (`{ eq: value }`) —
    // never a bare scalar. QueryDslValidator's default-deny whitelist rejects
    // the legacy Sequelize-style shape at runtime (F3 Drizzle cutover).
    // WHERE isActive=true AND isExecuted=false ORDER BY executionOrder ASC (D2/D4/D5)
    const pendingQuery: QueryStatement = {
      where: {
        and: [{ isActive: { eq: true } }, { isExecuted: { eq: false } }],
      },
      order: [{ field: 'executionOrder', dir: 'asc' }],
    };

    const pendingMigrations = await this.getMigrationsService.main(
      pendingQuery,
      constraint,
      handlerMeta,
    );

    if (!pendingMigrations || pendingMigrations.length === 0) {
      return true;
    }

    // Step 2 — deploy all pending migrations in ONE all-or-nothing transaction (D4).
    // Drizzle port: no raw model instances to prefetch — executeDdl updates
    // flags by id, parameterized, inside the shared `tx` handle.
    await this.db.transaction(async (tx) => {
      for (const migration of pendingMigrations) {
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
          migrationId: migration.id,
          migrationName: migration.name,
          transaction: tx,
          // isActive is user-controlled — run-scripts must not touch it (D5)
          flagUpdates: {
            isExecuted: true,
            executedAt: new Date().toISOString(),
          },
        });
      }
    });

    return true;
  }
}
// #endregion
