/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-category.aurora.yaml
 */
import { AutomationCreateStateMachineCategoryInput } from '@api/graphql.js';
import { AutomationDrizzleStateMachineCategoryRepository } from '@app/automation/state-machine-category/infrastructure/drizzle/automation-drizzle-state-machine-category.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationCreateStateMachineCategoryService {
  constructor(private readonly repository: AutomationDrizzleStateMachineCategoryRepository) {}

  async main(
    payload: AutomationCreateStateMachineCategoryInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
