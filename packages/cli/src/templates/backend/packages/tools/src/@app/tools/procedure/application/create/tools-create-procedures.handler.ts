/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { ToolsCreateProcedureInput } from '@api/graphql.js';
import { ToolsCreateProceduresService } from '@app/tools/procedure/application/create/tools-create-procedures.service.js';
import { ToolsProcedureFieldSchema } from '@app/tools/procedure/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsCreateProceduresHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ToolsCreateProceduresService,
  ) {}

  @EmitEvent('tools.procedure.created', { returnInputPayload: true })
  @ApplySchema({ schema: ToolsProcedureFieldSchema, operation: 'create' })
  async main(payload: ToolsCreateProcedureInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
