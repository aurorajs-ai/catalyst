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
 * ToolsUpScriptProcedureHandler
 *
 * Deploys (installs) a stored procedure / function / trigger by executing its
 * up-script DDL inside a single Postgres transaction.
 *
 * Business rules:
 *  - Targets the row identified by `payload.id` (the seeder upserts one row
 *    per procedure+version; the frontend selects the highest-version row).
 *  - Sets isExecuted=true, isActive=true, executedAt=now(), isUpdated=false.
 *  - Stores the live normalized SHA-256 hash of the deployed definition.
 *  - Surfaces DDL execution errors via the Aurora error pipeline
 *    (HttpException + translation key).
 *
 * Security: the DDL comes from git-tracked .sql files (loaded by the seeder),
 * not from user input. Catalog lookups inside executeDdl use bind parameters.
 */
@Injectable()
export class ToolsUpScriptProcedureHandler {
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

    // Step 2 — validate the up-script is present
    if (!procedure.upScript) {
      throw new HttpException(
        {
          message: `No upScript defined for procedure "${procedure.name}" version ${procedure.version}`,
          translation: 'tools.error.upScriptMissing',
          params: { name: procedure.name, version: procedure.version },
        },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    // Step 3 — fetch the raw model instance so executeDdl can update flags inside the tx
    const modelInstance = await this.procedureModel.findOne({ where: { id: procedure.id } });

    if (!modelInstance) {
      throw new NotFoundException(`ToolsProcedure model row with id: ${procedure.id}, not found`);
    }

    // Step 4 — deploy inside a transaction; errors propagate as HttpException
    await this.executeProcedureService.executeDdl({
      ddl: procedure.upScript,
      procedureId: procedure.id,
      procedureName: procedure.name,
      procedureType: procedure.type ?? ToolsProcedureTypeEnum.FUNCTION,
      procedureModel: modelInstance,
      // isActive is user-controlled opt-in (for run-all) — install must not touch it.
      flagUpdates: {
        isExecuted: true,
        isUpdated: false,
        executedAt: new Date(),
      },
    });

    return true;
  }
}
