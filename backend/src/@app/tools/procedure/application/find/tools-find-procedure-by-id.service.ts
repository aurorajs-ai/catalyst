/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsProcedure } from '@api/graphql.js';
import { ToolsDrizzleProcedureRepository } from '@app/tools/procedure/infrastructure/drizzle/tools-drizzle-procedure.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindProcedureByIdService {
  constructor(private readonly repository: ToolsDrizzleProcedureRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsProcedure> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
