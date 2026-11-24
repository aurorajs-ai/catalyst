/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsUpdateProceduresInput } from '@api/graphql.js';
import { ToolsDrizzleProcedureRepository } from '@app/tools/procedure/infrastructure/drizzle/tools-drizzle-procedure.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsUpdateProceduresService {
  constructor(private readonly repository: ToolsDrizzleProcedureRepository) {}

  async main(
    payload: ToolsUpdateProceduresInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    // Allow-list: the ONLY user-writable field is `isActive`.
    // All other fields are either file-sourced (upScript/downScript/name/type/version)
    // or system-managed by lifecycle endpoints/seeder
    // (hash/executedAt/checkedAt/isExecuted/isUpdated/sort).
    const safePayload: ToolsUpdateProceduresInput = {
      id: payload.id,
      isActive: payload.isActive,
    };

    await this.repository.update(safePayload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
