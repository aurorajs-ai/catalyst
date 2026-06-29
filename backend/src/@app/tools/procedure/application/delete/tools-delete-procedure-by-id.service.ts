/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
import { ToolsSequelizeProcedureRepository } from '@app/tools/procedure';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteProcedureByIdService {
  constructor(private readonly repository: ToolsSequelizeProcedureRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const procedure = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(procedure.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
