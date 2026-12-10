/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureRelationHostView } from '@api/graphql.js';
import { FixtureGetRelationHostViewsHandler } from '@app/fixture/relation-host-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostView.get')
export class FixtureGetRelationHostViewsResolver {
  constructor(private readonly handler: FixtureGetRelationHostViewsHandler) {}

  @Query('fixtureGetRelationHostViews')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FixtureRelationHostView[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
