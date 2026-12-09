/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsCreateProcedureInput } from '@api/graphql.js';
import { ToolsDrizzleProcedureRepository } from '@app/tools/procedure/infrastructure/drizzle/tools-drizzle-procedure.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCreateProceduresService {
  constructor(private readonly repository: ToolsDrizzleProcedureRepository) {}

  async main(payload: ToolsCreateProcedureInput[], handlerMeta?: HandlerMeta): Promise<void> {
    // upScript/downScript are readonly (SR-1.1) and excluded from ToolsCreateProcedureInput.
    // No stripping needed; the GraphQL input type enforces the restriction at the schema level.
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
