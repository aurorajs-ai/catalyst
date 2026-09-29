/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-state.aurora.yaml
 */
import { ToolsStateMachineState } from '@api/graphql.js';
import { ToolsGetStateMachineStatesService } from '@app/tools/state-machine-state/application/get/tools-get-state-machine-states.service.js';
import { ToolsStateMachineStateFieldSchema } from '@app/tools/state-machine-state/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetStateMachineStatesHandler {
  constructor(private readonly getService: ToolsGetStateMachineStatesService) {}

  @Format(ToolsStateMachineStateFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineState[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
