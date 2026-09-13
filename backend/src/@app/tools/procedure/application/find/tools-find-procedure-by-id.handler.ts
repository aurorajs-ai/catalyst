/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
import { ToolsProcedure } from '@api/graphql';
import { ToolsFindProcedureByIdService } from '@app/tools/procedure/application/find/tools-find-procedure-by-id.service';
import { ToolsProcedureFieldSchema } from '@app/tools/procedure/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindProcedureByIdHandler {
  constructor(private readonly findByIdService: ToolsFindProcedureByIdService) {}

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

    return procedure;
  }
}
