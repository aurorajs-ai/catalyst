/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsProcedureTypeEnum, ToolsUpdateProcedureByIdInput } from '@api/graphql.js';
import { ToolsUpdateProcedureByIdDto } from '@api/tools/procedure/index.js';
import { ToolsFindProcedureByIdService } from '@app/tools/procedure/application/find/tools-find-procedure-by-id.service.js';
import { ToolsExecuteProcedureService } from '@app/tools/procedure/shared/services/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';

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

    // Step 3 — deploy inside a transaction; errors propagate as HttpException.
    // Drizzle port: the flag update is a parameterized UPDATE by id inside the
    // service — no live model instance to fetch first (D3c raw-SQL port).
    await this.executeProcedureService.executeDdl({
      ddl: procedure.upScript,
      procedureId: procedure.id,
      procedureName: procedure.name,
      procedureType: procedure.type ?? ToolsProcedureTypeEnum.FUNCTION,
      // isActive is user-controlled opt-in (for run-all) — install must not touch it.
      flagUpdates: {
        isExecuted: true,
        isUpdated: false,
        executedAt: new Date().toISOString(),
      },
    });

    return true;
  }
}
