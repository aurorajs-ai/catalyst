/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-entity.aurora.yaml
 */
import { ToolsCustomFieldEntity } from '@api/graphql';
import { ToolsGetCustomFieldEntitiesHandler } from '@app/tools/custom-field-entity';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldEntity.get')
export class ToolsGetCustomFieldEntitiesResolver {
  constructor(private readonly handler: ToolsGetCustomFieldEntitiesHandler) {}

  @Query('toolsGetCustomFieldEntities')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ToolsCustomFieldEntity[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
