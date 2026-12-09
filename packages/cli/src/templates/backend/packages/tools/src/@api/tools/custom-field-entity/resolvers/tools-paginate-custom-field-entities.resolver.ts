/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ToolsPaginateCustomFieldEntitiesHandler } from '@app/tools/custom-field-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.customFieldEntity.get')
export class ToolsPaginateCustomFieldEntitiesResolver {
  constructor(private readonly handler: ToolsPaginateCustomFieldEntitiesHandler) {}

  @Query('toolsPaginateCustomFieldEntities')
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
