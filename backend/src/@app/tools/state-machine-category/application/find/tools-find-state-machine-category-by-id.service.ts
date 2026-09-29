/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { ToolsStateMachineCategory } from '@api/graphql.js';
import { ToolsDrizzleStateMachineCategoryRepository } from '@app/tools/state-machine-category/infrastructure/drizzle/tools-drizzle-state-machine-category.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineCategoryByIdService {
  constructor(private readonly repository: ToolsDrizzleStateMachineCategoryRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineCategory> {
    const stateMachineCategory = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return stateMachineCategory;
  }
}
