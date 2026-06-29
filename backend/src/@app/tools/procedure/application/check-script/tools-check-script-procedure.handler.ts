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
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

/**
 * ToolsCheckScriptProcedureHandler
 *
 * Detects drift by recomputing the SHA-256 hash of the live Postgres-normalized
 * definition and comparing it to the stored hash from the last deploy.
 *
 * Business rules:
 *  - Recomputes the live hash via pg_get_functiondef (FUNCTION/PROCEDURE) or
 *    pg_get_triggerdef (TRIGGER) — branches by type.
 *  - Sets isUpdated=true when hashes differ (drift detected).
 *  - Sets isUpdated=false when hashes match (consistent).
 *  - Always updates checkedAt regardless of drift outcome.
 *  - Does NOT execute DDL; no transaction required for the hash query.
 *
 * Security: catalog lookup uses bind parameters (no name interpolation).
 *
 * Permission: protected by 'tools.procedure.update' (write) at the resolver
 * layer because this handler mutates state (isUpdated, checkedAt).
 */
@Injectable()
export class ToolsCheckScriptProcedureHandler {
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
    // Step 1 — resolve the target procedure by id using the correct findById service
    const procedure = await this.findProcedureByIdService.main(payload.id, constraint, handlerMeta);

    if (!procedure) {
      throw new NotFoundException(`ToolsProcedure with id: ${payload.id}, not found`);
    }

    // Step 2 — recompute the live hash from the Postgres catalog (no transaction needed)
    const liveHash = await this.executeProcedureService.computeLiveHash(
      procedure.name,
      procedure.type ?? ToolsProcedureTypeEnum.FUNCTION,
      null,
    );

    // Step 3 — compare hashes to detect drift
    const isDrift = liveHash !== procedure.hash;

    // Step 4 — update the row flags (outside a DDL transaction — this is just a flag update)
    const modelInstance = await this.procedureModel.findOne({ where: { id: procedure.id } });

    if (!modelInstance) {
      throw new NotFoundException(`ToolsProcedure model row with id: ${procedure.id}, not found`);
    }

    await modelInstance.update(
      {
        isUpdated: isDrift,
        checkedAt: new Date().toISOString(),
      },
      {},
    );

    return true;
  }
}
