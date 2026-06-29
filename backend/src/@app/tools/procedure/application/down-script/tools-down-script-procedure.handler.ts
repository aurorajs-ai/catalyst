/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
import { ToolsProcedureTypeEnum, ToolsUpdateProcedureByIdInput } from '@api/graphql';
import { ToolsUpdateProcedureByIdDto } from '@api/tools/procedure';
import { ToolsFindProcedureByIdService } from '@app/tools/procedure';
import { ToolsProcedureModel } from '@app/tools/procedure/infrastructure/sequelize/tools-sequelize-procedure.model';
import { ToolsExecuteProcedureService } from '@app/tools/procedure/shared/services';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

/**
 * ToolsDownScriptProcedureHandler
 *
 * Uninstalls (drops) a stored procedure / function / trigger by executing its
 * down-script DDL inside a single Postgres transaction.
 *
 * Business rules:
 *  - Targets the row identified by `payload.id`.
 *  - Sets isActive=false, isExecuted=false, clears executedAt and checkedAt.
 *  - Clears the stored hash (the object no longer exists in the catalog).
 *  - Surfaces DDL execution errors via the Aurora error pipeline.
 *
 * Security: the DDL comes from git-tracked .sql files. Catalog lookups inside
 * executeDdl use bind parameters (no name interpolation).
 */
@Injectable()
export class ToolsDownScriptProcedureHandler {
  constructor(
    private readonly findProcedureByIdService: ToolsFindProcedureByIdService,
    @InjectModel(ToolsProcedureModel)
    private readonly procedureModel: typeof ToolsProcedureModel,
    private readonly executeProcedureService: ToolsExecuteProcedureService,
  ) {}

  async main(
    payload: ToolsUpdateProcedureByIdInput | ToolsUpdateProcedureByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // Step 1 — resolve the target procedure by id using the idiomatic findById service
    const procedure = await this.findProcedureByIdService.main(payload.id, constraint, handlerMeta);

    if (!procedure) {
      throw new NotFoundException(`ToolsProcedure with id: ${payload.id}, not found`);
    }

    // Step 2 — validate the down-script is present
    if (!procedure.downScript) {
      throw new HttpException(
        {
          message: `No downScript defined for procedure "${procedure.name}" version ${procedure.version}`,
          translation: 'tools.error.downScriptMissing',
          params: { name: procedure.name, version: procedure.version },
        },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    // Step 3 — fetch the raw model instance for flag updates inside the tx
    const modelInstance = await this.procedureModel.findOne({ where: { id: procedure.id } });

    if (!modelInstance) {
      throw new NotFoundException(`ToolsProcedure model row with id: ${procedure.id}, not found`);
    }

    // Step 4 — drop inside a transaction; errors propagate as HttpException
    await this.executeProcedureService.executeDdl({
      ddl: procedure.downScript,
      procedureId: procedure.id,
      procedureName: procedure.name,
      procedureType: procedure.type ?? ToolsProcedureTypeEnum.FUNCTION,
      procedureModel: modelInstance,
      // isActive is user-controlled opt-in (for run-all) — uninstall must not touch it.
      flagUpdates: {
        isExecuted: false,
        isUpdated: false,
        executedAt: null,
        checkedAt: null,
        hash: null,
      },
    });

    return true;
  }
}
