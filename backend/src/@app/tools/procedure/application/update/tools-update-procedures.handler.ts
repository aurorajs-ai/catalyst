/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsProcedure, ToolsUpdateProceduresInput } from '@api/graphql.js';
import { ToolsGetProceduresService } from '@app/tools/procedure/application/get/tools-get-procedures.service.js';
import { ToolsUpdateProceduresService } from '@app/tools/procedure/application/update/tools-update-procedures.service.js';
import { ToolsProcedureFieldSchema } from '@app/tools/procedure/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsUpdateProceduresHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: ToolsUpdateProceduresService,
    private readonly getService: ToolsGetProceduresService,
  ) {}

  @EmitEvent('tools.procedure.updated')
  @ApplySchema({ schema: ToolsProcedureFieldSchema, operation: 'update' })
  async main(
    payload: ToolsUpdateProceduresInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsProcedure[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
