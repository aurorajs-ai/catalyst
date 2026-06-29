/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
import { ToolsProcedureTypeEnum, ToolsUpdateProcedureByIdInput } from '@api/graphql';
import { ToolsUpdateProcedureByIdDto } from '@api/tools/procedure';
import { ToolsGetProceduresService } from '@app/tools/procedure';
import { ToolsProcedureModel } from '@app/tools/procedure/infrastructure/sequelize/tools-sequelize-procedure.model';
import { ToolsExecuteProcedureService } from '@app/tools/procedure/shared/services';
import { HandlerMeta, Operator, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Sequelize, Transaction } from 'sequelize';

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
 * All-or-nothing: a single Sequelize transaction wraps all DDL executions.
 * If any DDL fails, Postgres rolls back the entire batch — no partial state.
 *
 * Security: the DDL comes from git-tracked .sql files. Catalog lookups inside
 * executeDdl use bind parameters (no interpolation).
 */
@Injectable()
export class ToolsRunScriptsProcedureHandler {
  constructor(
    private readonly getProceduresService: ToolsGetProceduresService,
    @InjectModel(ToolsProcedureModel)
    private readonly procedureModel: typeof ToolsProcedureModel,
    private readonly executeProcedureService: ToolsExecuteProcedureService,
    @InjectConnection()
    private readonly sequelize: Sequelize,
  ) {}

  async main(
    _payload: ToolsUpdateProcedureByIdInput | ToolsUpdateProcedureByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // Step 1 — fetch active pending procedures (not executed, or drifted).
    // isActive = user's opt-in flag that gates run-all; inactive procedures must be skipped.
    // Canonical Aurora QueryStatement form: Operator enum as computed keys (never string literals),
    // field equality as { fieldName: value } — never the old {column, operator, value} shape.
    // Shape: isActive=true AND (isExecuted=false OR isUpdated=true)
    const pendingQuery: QueryStatement = {
      where: {
        [Operator.and]: [
          { isActive: true },
          { [Operator.or]: [{ isExecuted: false }, { isUpdated: true }] },
        ],
      },
      order: [
        ['name', 'ASC'],
        ['version', 'DESC'],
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

    // Step 3 — fetch raw model instances for flag updates inside the transaction
    const targetIds = targetProcedures.map((p) => p.id);
    const modelInstances = await this.procedureModel.findAll({
      where: { id: targetIds },
    });
    const instanceById = new Map(modelInstances.map((m) => [m.id, m]));

    // Step 4 — deploy all targets in ONE all-or-nothing transaction
    await this.sequelize.transaction(async (t: Transaction) => {
      for (const proc of targetProcedures) {
        const modelInstance = instanceById.get(proc.id);
        if (!modelInstance || !proc.upScript) {
          continue;
        }

        await this.executeProcedureService.executeDdl({
          ddl: proc.upScript,
          procedureId: proc.id,
          procedureName: proc.name,
          procedureType: proc.type ?? ToolsProcedureTypeEnum.FUNCTION,
          procedureModel: modelInstance,
          transaction: t,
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
