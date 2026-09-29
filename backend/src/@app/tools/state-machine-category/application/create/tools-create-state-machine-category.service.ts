/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { ToolsCreateStateMachineCategoryInput } from '@api/graphql.js';
import { ToolsDrizzleStateMachineCategoryRepository } from '@app/tools/state-machine-category/infrastructure/drizzle/tools-drizzle-state-machine-category.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsCreateStateMachineCategoryService {
  constructor(private readonly repository: ToolsDrizzleStateMachineCategoryRepository) {}

  async main(
    payload: ToolsCreateStateMachineCategoryInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
