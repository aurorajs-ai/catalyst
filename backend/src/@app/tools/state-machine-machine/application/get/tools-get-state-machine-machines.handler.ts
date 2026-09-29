/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-machine.aurora.yaml
 */
import { ToolsStateMachineMachine } from '@api/graphql.js';
import { ToolsGetStateMachineMachinesService } from '@app/tools/state-machine-machine/application/get/tools-get-state-machine-machines.service.js';
import { ToolsStateMachineMachineFieldSchema } from '@app/tools/state-machine-machine/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetStateMachineMachinesHandler {
  constructor(private readonly getService: ToolsGetStateMachineMachinesService) {}

  @Format(ToolsStateMachineMachineFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineMachine[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
