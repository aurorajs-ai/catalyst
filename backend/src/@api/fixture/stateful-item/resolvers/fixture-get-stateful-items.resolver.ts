/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { FixtureStatefulItem } from '@api/graphql.js';
import { FixtureGetStatefulItemsHandler } from '@app/fixture/stateful-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.statefulItem.get')
export class FixtureGetStatefulItemsResolver {
  constructor(private readonly handler: FixtureGetStatefulItemsHandler) {}

  @Query('fixtureGetStatefulItems')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FixtureStatefulItem[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
