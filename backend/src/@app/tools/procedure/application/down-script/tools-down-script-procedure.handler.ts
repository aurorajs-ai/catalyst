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

    // Step 3 — drop inside a transaction; errors propagate as HttpException.
    // Drizzle port: the flag update is a parameterized UPDATE by id inside the
    // service — no live model instance to fetch first (D3c raw-SQL port).
    await this.executeProcedureService.executeDdl({
      ddl: procedure.downScript,
      procedureId: procedure.id,
      procedureName: procedure.name,
      procedureType: procedure.type ?? ToolsProcedureTypeEnum.FUNCTION,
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
