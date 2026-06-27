/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ToolsPaginateKeyValuesHandler } from '@app/tools/key-value';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('tools.keyValue.get')
export class ToolsPaginateKeyValuesResolver {
  constructor(private readonly handler: ToolsPaginateKeyValuesHandler) {}

  @Query('toolsPaginateKeyValues')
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
