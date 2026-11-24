/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsProcedure } from '@api/graphql.js';
import { ToolsFindProcedureService } from '@app/tools/procedure/application/find/tools-find-procedure.service.js';
import { ToolsProcedureFieldSchema } from '@app/tools/procedure/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindProcedureHandler {
  constructor(private readonly findService: ToolsFindProcedureService) {}

  @Format(ToolsProcedureFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsProcedure> {
    const procedure = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!procedure) {
      throw new NotFoundException(`ToolsProcedure not found`);
    }

    return procedure;
  }
}
