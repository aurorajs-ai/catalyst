/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateCustomFieldGroupsHandler } from '@app/tools/custom-field-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldGroup.get')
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
