/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsProcedureTypeEnum, ToolsUpdateProcedureByIdInput } from '@api/graphql.js';
import { ToolsUpdateProcedureByIdDto } from '@api/tools/procedure/index.js';
import { ToolsFindProcedureByIdService } from '@app/tools/procedure/application/find/tools-find-procedure-by-id.service.js';
import { ToolsExecuteProcedureService } from '@app/tools/procedure/shared/services/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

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

    // Step 4 — update the row flags (outside a DDL transaction — this is just a flag update).
    // Drizzle port: parameterized UPDATE by id, no live model instance to fetch first.
    await this.executeProcedureService.updateFlags(procedure.id, {
      isUpdated: isDrift,
      checkedAt: new Date().toISOString(),
    });

    return true;
  }
}
