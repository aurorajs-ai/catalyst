/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsProcedureTypeEnum, ToolsUpdateProcedureByIdInput } from '@api/graphql.js';
import { ToolsUpdateProcedureByIdDto } from '@api/tools/procedure/index.js';
import { ToolsGetProceduresService } from '@app/tools/procedure/application/get/tools-get-procedures.service.js';
import { ToolsExecuteProcedureService } from '@app/tools/procedure/shared/services/index.js';
import { DrizzleRawSqlConnection } from '@app/tools/shared/index.js';
import { DRIZZLE_CONNECTION, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

/**
 * ToolsRunScriptsProcedureHandler
 *
 * Deploys ALL pending procedures in ONE all-or-nothing Postgres transaction.
 *
 * "Pending" definition (new gating — NOT semver against package.json):
 *  - A procedure version is pending when it needs (re)deploy:
 *    isExecuted=false (never deployed) OR isUpdated=true (drift detected).
 *  - Among all pending rows, select ONLY the HIGHEST version per procedure name
 *    (the desired state per D2 design). Lower-version rows are git history.
 *
 * All-or-nothing: ONE Drizzle transaction wraps all DDL executions. If any DDL
 * fails, Postgres rolls back the entire batch — no partial state.
 *
 * Security: the DDL comes from git-tracked .sql files. Catalog lookups inside
 * executeDdl use bind parameters (no interpolation).
 */
@Injectable()
export class ToolsRunScriptsProcedureHandler {
  constructor(
    private readonly getProceduresService: ToolsGetProceduresService,
    private readonly executeProcedureService: ToolsExecuteProcedureService,
    @Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleRawSqlConnection,
  ) {}

  async main(
    _payload: ToolsUpdateProcedureByIdInput | ToolsUpdateProcedureByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // Step 1 — fetch active pending procedures (not executed, or drifted).
    // isActive = user's opt-in flag that gates run-all; inactive procedures must be skipped.
    // Canonical Aurora Query DSL: `and`/`or` as plain string keys (never `[Operator.and]`
    // computed brackets), every comparison as an operator OBJECT (`{ eq: value }`) —
    // never a bare scalar. QueryDslValidator's default-deny whitelist rejects
    // the legacy Sequelize-style shape at runtime (F3 Drizzle cutover).
    // Shape: isActive=true AND (isExecuted=false OR isUpdated=true)
    const pendingQuery: QueryStatement = {
      where: {
        and: [
          { isActive: { eq: true } },
          { or: [{ isExecuted: { eq: false } }, { isUpdated: { eq: true } }] },
        ],
      },
      order: [
        { field: 'name', dir: 'asc' },
        { field: 'version', dir: 'desc' },
      ],
    };

    const allPending = await this.getProceduresService.main(pendingQuery, constraint, handlerMeta);

    if (!allPending || allPending.length === 0) {
      return true;
    }

    // Step 2 — select highest version per procedure name (desired state per D2)
    const highestByName = new Map<string, (typeof allPending)[0]>();
    for (const proc of allPending) {
      if (!highestByName.has(proc.name)) {
        // Since ordered by version DESC, first occurrence is the highest
        highestByName.set(proc.name, proc);
      }
    }
    const targetProcedures = Array.from(highestByName.values());

    // Step 3 — deploy all targets in ONE all-or-nothing transaction.
    // Drizzle port: no raw model instances to prefetch — executeDdl updates
    // flags by id, parameterized, inside the shared `tx` handle.
    await this.db.transaction(async (tx) => {
      for (const proc of targetProcedures) {
        if (!proc.upScript) {
          continue;
        }

        await this.executeProcedureService.executeDdl({
          ddl: proc.upScript,
          procedureId: proc.id,
          procedureName: proc.name,
          procedureType: proc.type ?? ToolsProcedureTypeEnum.FUNCTION,
          transaction: tx,
          flagUpdates: {
            isExecuted: true,
            isActive: true,
            isUpdated: false,
            executedAt: new Date().toISOString(),
          },
        });
      }
    });

    return true;
  }
}
