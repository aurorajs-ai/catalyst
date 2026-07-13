/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ToolsPaginateCustomFieldGroupsHandler } from '@app/tools/custom-field-group';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth() // manually maintained, re-apply after regen (design.md D6 - reads stay authenticated-only, no customField.manage)
export class ToolsPaginateCustomFieldGroupsResolver {
  constructor(private readonly handler: ToolsPaginateCustomFieldGroupsHandler) {}

  @Query('toolsPaginateCustomFieldGroups')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
