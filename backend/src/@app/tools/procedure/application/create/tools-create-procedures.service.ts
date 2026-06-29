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
    // Strip write-protected DDL fields from every item in the batch.
    const safePayload = payload.map((item) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { upScript, downScript, name, type, version, ...rest } = item;
      return rest as ToolsCreateProcedureInput;
    });

    await this.repository.insert(safePayload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
