/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-history.aurora.yaml
 */
import { ToolsCreateStateMachineHistoryInput } from '@api/graphql.js';
import { ToolsDrizzleStateMachineHistoryRepository } from '@app/tools/state-machine-history/infrastructure/drizzle/tools-drizzle-state-machine-history.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCreateStateMachineHistoryService {
  constructor(private readonly repository: ToolsDrizzleStateMachineHistoryRepository) {}

  async main(
    payload: ToolsCreateStateMachineHistoryInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
