/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
import { ToolsProcedure } from '@api/graphql';
import { ToolsDeleteProcedureByIdService } from '@app/tools/procedure/application/delete/tools-delete-procedure-by-id.service';
import { ToolsFindProcedureByIdService } from '@app/tools/procedure/application/find/tools-find-procedure-by-id.service';
import { ToolsProcedureFieldSchema } from '@app/tools/procedure/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ToolsDeleteProcedureByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ToolsDeleteProcedureByIdService,
    private readonly findByIdService: ToolsFindProcedureByIdService,
  ) {}

  @EmitEvent('tools.procedure.deleted')
  @Format(ToolsProcedureFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsProcedure> {
    const procedure = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!procedure) {
      throw new NotFoundException(`ToolsProcedure with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return procedure;
  }
}
