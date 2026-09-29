/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { ToolsUpdateStateMachineCategoryByIdInput } from '@api/graphql.js';
import { ToolsDrizzleStateMachineCategoryRepository } from '@app/tools/state-machine-category/infrastructure/drizzle/tools-drizzle-state-machine-category.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsUpdateStateMachineCategoryByIdService {
  constructor(private readonly repository: ToolsDrizzleStateMachineCategoryRepository) {}

  async main(
    payload: ToolsUpdateStateMachineCategoryByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
