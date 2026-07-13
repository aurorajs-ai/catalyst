/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { ToolsCustomFieldGroup } from '@api/graphql';
import { ToolsGetCustomFieldGroupsHandler } from '@app/tools/custom-field-group';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth() // manually maintained, re-apply after regen (design.md D6 - reads stay authenticated-only, no customField.manage)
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
