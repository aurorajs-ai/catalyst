/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-category.aurora.yaml
 */
import {
  ToolsStateMachineCategory,
  ToolsUpdateStateMachineCategoryByIdInput,
} from '@api/graphql.js';
import { ToolsUpdateStateMachineCategoryByIdHandler } from '@app/tools/state-machine-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.stateMachineCategory.update')
export class ToolsUpdateStateMachineCategoryByIdResolver {
  constructor(private readonly handler: ToolsUpdateStateMachineCategoryByIdHandler) {}

  @Mutation('toolsUpdateStateMachineCategoryById')
  async main(
    @Args('payload') payload: ToolsUpdateStateMachineCategoryByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ToolsStateMachineCategory> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
