/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsDrizzleProcedureRepository } from '@app/tools/procedure/infrastructure/drizzle/tools-drizzle-procedure.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDeleteProceduresService {
  constructor(private readonly repository: ToolsDrizzleProcedureRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const procedures = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (procedures.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
