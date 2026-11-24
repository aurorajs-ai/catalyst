/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { FixturePaginateStatefulItemsHandler } from '@app/fixture/stateful-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.statefulItem.get')
export class FixturePaginateStatefulItemsResolver {
  constructor(private readonly handler: FixturePaginateStatefulItemsHandler) {}

  @Query('fixturePaginateStatefulItems')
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
