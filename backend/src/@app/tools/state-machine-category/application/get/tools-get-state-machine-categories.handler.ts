/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import { ToolsStateMachineCategory } from '@api/graphql.js';
import { ToolsGetStateMachineCategoriesService } from '@app/tools/state-machine-category/application/get/tools-get-state-machine-categories.service.js';
import { ToolsStateMachineCategoryFieldSchema } from '@app/tools/state-machine-category/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsGetStateMachineCategoriesHandler {
  constructor(private readonly getService: ToolsGetStateMachineCategoriesService) {}

  @Format(ToolsStateMachineCategoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ToolsStateMachineCategory[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
