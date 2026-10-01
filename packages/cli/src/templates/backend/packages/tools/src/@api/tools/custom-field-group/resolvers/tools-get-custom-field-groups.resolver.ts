/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { ToolsCustomFieldGroup } from '@api/graphql.js';
import { ToolsGetCustomFieldGroupsHandler } from '@app/tools/custom-field-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldGroup.get')
export class ToolsGetCustomFieldGroupsResolver {
  constructor(private readonly handler: ToolsGetCustomFieldGroupsHandler) {}

  @Query('toolsGetCustomFieldGroups')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsCustomFieldGroup[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
