/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { ToolsStateMachineCategory } from '@api/graphql.js';
import { ToolsFindStateMachineCategoryService } from '@app/tools/state-machine-category/application/find/tools-find-state-machine-category.service.js';
import { ToolsStateMachineCategoryFieldSchema } from '@app/tools/state-machine-category/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineCategoryHandler {
  constructor(private readonly findService: ToolsFindStateMachineCategoryService) {}

  @Format(ToolsStateMachineCategoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineCategory> {
    const stateMachineCategory = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!stateMachineCategory) {
      throw new NotFoundException(`ToolsStateMachineCategory not found`);
    }

    return stateMachineCategory;
  }
}
