/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateStateMachineMachinesService } from '@app/tools/state-machine-machine/application/paginate/tools-paginate-state-machine-machines.service.js';
import { ToolsStateMachineMachineFieldSchema } from '@app/tools/state-machine-machine/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsPaginateStateMachineMachinesHandler {
  constructor(private readonly paginateService: ToolsPaginateStateMachineMachinesService) {}

  @Format(ToolsStateMachineMachineFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
