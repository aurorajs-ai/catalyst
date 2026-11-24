/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import { AutomationStateMachineCategory } from '@api/graphql.js';
import { AutomationDrizzleStateMachineCategoryRepository } from '@app/automation/state-machine-category/infrastructure/drizzle/automation-drizzle-state-machine-category.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationFindStateMachineCategoryService {
  constructor(private readonly repository: AutomationDrizzleStateMachineCategoryRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineCategory> {
    const stateMachineCategory = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return stateMachineCategory;
  }
}
