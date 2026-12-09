/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsCreateProcedureInput, ToolsProcedure } from '@api/graphql.js';
import { ToolsCreateProcedureService } from '@app/tools/procedure/application/create/tools-create-procedure.service.js';
import { ToolsFindProcedureByIdService } from '@app/tools/procedure/application/find/tools-find-procedure-by-id.service.js';
import { ToolsProcedureFieldSchema } from '@app/tools/procedure/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateProcedureHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateProcedureService,
    private readonly findByIdService: ToolsFindProcedureByIdService,
  ) {}

  @EmitEvent('tools.procedure.created')
  @ApplySchema({ schema: ToolsProcedureFieldSchema, operation: 'create' })
  async main(
    payload: ToolsCreateProcedureInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsProcedure> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
