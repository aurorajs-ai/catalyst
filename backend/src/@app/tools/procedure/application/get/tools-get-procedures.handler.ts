/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
import { ToolsProcedure } from '@api/graphql';
import { ToolsGetProceduresService } from '@app/tools/procedure/application/get/tools-get-procedures.service';
import { ToolsProcedureFieldSchema } from '@app/tools/procedure/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetProceduresHandler {
  constructor(private readonly getService: ToolsGetProceduresService) {}

  @Format(ToolsProcedureFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsProcedure[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
