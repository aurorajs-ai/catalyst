/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-category.module.yaml
 */
import { AutomationStateMachineCategory } from '@api/graphql.js';
import { AutomationFindStateMachineCategoryByIdService } from '@app/automation/state-machine-category/application/find/automation-find-state-machine-category-by-id.service.js';
import { AutomationStateMachineCategoryFieldSchema } from '@app/automation/state-machine-category/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class AutomationFindStateMachineCategoryByIdHandler {
  constructor(private readonly findByIdService: AutomationFindStateMachineCategoryByIdService) {}

  @Format(AutomationStateMachineCategoryFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<AutomationStateMachineCategory> {
    const stateMachineCategory = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!stateMachineCategory) {
      throw new NotFoundException(`AutomationStateMachineCategory with id: ${id}, not found`);
    }

    return stateMachineCategory;
  }
}
