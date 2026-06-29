/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
import { ToolsCreateProcedureInput } from '@api/graphql';
import { ToolsSequelizeProcedureRepository } from '@app/tools/procedure';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCreateProceduresService {
  constructor(private readonly repository: ToolsSequelizeProcedureRepository) {}

  async main(payload: ToolsCreateProcedureInput[], handlerMeta?: HandlerMeta): Promise<void> {
    // upScript/downScript are readonly (SR-1.1) and excluded from ToolsCreateProcedureInput.
    // No stripping needed; the GraphQL input type enforces the restriction at the schema level.
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
