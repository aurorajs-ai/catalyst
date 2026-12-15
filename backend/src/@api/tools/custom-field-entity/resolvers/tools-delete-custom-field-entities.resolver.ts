/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { ToolsCustomFieldEntity } from '@api/graphql.js';
import { ToolsDeleteCustomFieldEntitiesHandler } from '@app/tools/custom-field-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldEntity.delete')
export class ToolsDeleteCustomFieldEntitiesResolver {
  constructor(private readonly handler: ToolsDeleteCustomFieldEntitiesHandler) {}

  @Mutation('toolsDeleteCustomFieldEntities')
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
