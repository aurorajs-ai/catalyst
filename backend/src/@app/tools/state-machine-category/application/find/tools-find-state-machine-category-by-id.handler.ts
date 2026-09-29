/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { ToolsStateMachineCategory } from '@api/graphql.js';
import { ToolsFindStateMachineCategoryByIdService } from '@app/tools/state-machine-category/application/find/tools-find-state-machine-category-by-id.service.js';
import { ToolsStateMachineCategoryFieldSchema } from '@app/tools/state-machine-category/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsFindStateMachineCategoryByIdHandler {
  constructor(private readonly findByIdService: ToolsFindStateMachineCategoryByIdService) {}

  @Format(ToolsStateMachineCategoryFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineCategory> {
    const stateMachineCategory = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!stateMachineCategory) {
      throw new NotFoundException(`ToolsStateMachineCategory with id: ${id}, not found`);
    }

    return stateMachineCategory;
  }
}
