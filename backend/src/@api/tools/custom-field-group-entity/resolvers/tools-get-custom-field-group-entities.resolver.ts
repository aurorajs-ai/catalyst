/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { ToolsCustomFieldGroupEntity } from '@api/graphql';
import { ToolsGetCustomFieldGroupEntitiesHandler } from '@app/tools/custom-field-group-entity';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth() // manually maintained, re-apply after regen (design.md D6 - reads stay authenticated-only, no customField.manage)
export class ToolsGetCustomFieldGroupEntitiesResolver {
  constructor(private readonly handler: ToolsGetCustomFieldGroupEntitiesHandler) {}

  @Query('toolsGetCustomFieldGroupEntities')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsCustomFieldGroupEntity[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
