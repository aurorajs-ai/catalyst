/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
import { ToolsCreateProcedureInput } from '@api/graphql';
import { ToolsSequelizeProcedureRepository } from '@app/tools/procedure';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCreateProcedureService {
  constructor(private readonly repository: ToolsSequelizeProcedureRepository) {}

  async main(payload: ToolsCreateProcedureInput, handlerMeta?: HandlerMeta): Promise<void> {
    // Strip write-protected DDL fields — these are managed exclusively by the
    // internal lifecycle endpoints (up-script, down-script) and the boot seeder.
    // A user cannot set them via the create/update API.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { upScript, downScript, name, type, version, ...safePayload } = payload;

    await this.repository.create(safePayload as ToolsCreateProcedureInput, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
