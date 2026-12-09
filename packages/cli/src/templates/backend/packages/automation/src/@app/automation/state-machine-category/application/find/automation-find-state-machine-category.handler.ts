/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import { AutomationStateMachineCategory } from '@api/graphql.js';
import { AutomationFindStateMachineCategoryService } from '@app/automation/state-machine-category/application/find/automation-find-state-machine-category.service.js';
import { AutomationStateMachineCategoryFieldSchema } from '@app/automation/state-machine-category/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindStateMachineCategoryHandler {
  constructor(private readonly findService: AutomationFindStateMachineCategoryService) {}

  @Format(AutomationStateMachineCategoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineCategory> {
    const stateMachineCategory = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!stateMachineCategory) {
      throw new NotFoundException(`AutomationStateMachineCategory not found`);
    }

    return stateMachineCategory;
  }
}
