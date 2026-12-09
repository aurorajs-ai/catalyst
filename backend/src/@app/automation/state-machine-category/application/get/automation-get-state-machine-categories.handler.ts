/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import { AutomationStateMachineCategory } from '@api/graphql.js';
import { AutomationGetStateMachineCategoriesService } from '@app/automation/state-machine-category/application/get/automation-get-state-machine-categories.service.js';
import { AutomationStateMachineCategoryFieldSchema } from '@app/automation/state-machine-category/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationGetStateMachineCategoriesHandler {
  constructor(private readonly getService: AutomationGetStateMachineCategoriesService) {}

  @Format(AutomationStateMachineCategoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineCategory[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
