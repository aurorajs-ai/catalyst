/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import { ToolsStateMachineTransition } from '@api/graphql.js';
import { ToolsGetStateMachineTransitionsService } from '@app/tools/state-machine-transition/application/get/tools-get-state-machine-transitions.service.js';
import { ToolsStateMachineTransitionFieldSchema } from '@app/tools/state-machine-transition/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetStateMachineTransitionsHandler {
  constructor(private readonly getService: ToolsGetStateMachineTransitionsService) {}

  @Format(ToolsStateMachineTransitionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineTransition[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
