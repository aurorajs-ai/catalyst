/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsProcedure } from '@api/graphql.js';
import { ToolsDeleteProceduresService } from '@app/tools/procedure/application/delete/tools-delete-procedures.service.js';
import { ToolsGetProceduresService } from '@app/tools/procedure/application/get/tools-get-procedures.service.js';
import { ToolsProcedureFieldSchema } from '@app/tools/procedure/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteProceduresHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ToolsDeleteProceduresService,
    private readonly getService: ToolsGetProceduresService,
  ) {}

  @EmitEvent('tools.procedure.deleted')
  @Format(ToolsProcedureFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsProcedure[]> {
    const procedures = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return procedures;
  }
}
