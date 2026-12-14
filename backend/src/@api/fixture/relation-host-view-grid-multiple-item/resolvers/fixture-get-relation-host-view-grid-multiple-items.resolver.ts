/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml
 */
import { FixtureRelationHostViewGridMultipleItem } from '@api/graphql.js';
import { FixtureGetRelationHostViewGridMultipleItemsHandler } from '@app/fixture/relation-host-view-grid-multiple-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostViewGridMultipleItem.get')
export class FixtureGetRelationHostViewGridMultipleItemsResolver {
  constructor(private readonly handler: FixtureGetRelationHostViewGridMultipleItemsHandler) {}

  @Query('fixtureGetRelationHostViewGridMultipleItems')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FixtureRelationHostViewGridMultipleItem[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
