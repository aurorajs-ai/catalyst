/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
import { ToolsProcedure } from '@api/graphql';
import { ToolsFindProcedureService } from '@app/tools/procedure/application/find/tools-find-procedure.service';
import { ToolsProcedureFieldSchema } from '@app/tools/procedure/domain';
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
