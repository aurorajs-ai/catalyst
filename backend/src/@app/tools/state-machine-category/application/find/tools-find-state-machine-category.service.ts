/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { ToolsStateMachineCategory } from '@api/graphql.js';
import { ToolsDrizzleStateMachineCategoryRepository } from '@app/tools/state-machine-category/infrastructure/drizzle/tools-drizzle-state-machine-category.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineCategoryService {
  constructor(private readonly repository: ToolsDrizzleStateMachineCategoryRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineCategory> {
    const stateMachineCategory = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return stateMachineCategory;
  }
}
