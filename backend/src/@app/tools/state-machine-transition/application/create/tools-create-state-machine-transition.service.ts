/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import { ToolsCreateStateMachineTransitionInput } from '@api/graphql.js';
import { ToolsDrizzleStateMachineTransitionRepository } from '@app/tools/state-machine-transition/infrastructure/drizzle/tools-drizzle-state-machine-transition.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCreateStateMachineTransitionService {
  constructor(private readonly repository: ToolsDrizzleStateMachineTransitionRepository) {}

  async main(
    payload: ToolsCreateStateMachineTransitionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
