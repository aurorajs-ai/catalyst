/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureMaxRelationHostViewHandler } from '@app/fixture/relation-host-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostView.get')
export class FixtureMaxRelationHostViewResolver {
  constructor(private readonly handler: FixtureMaxRelationHostViewHandler) {}

  @Query('fixtureMaxRelationHostView')
  async main(
    @Args('field') field: string,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<number> {
    return await this.handler.main(field, queryStatement, constraint, {
      timezone,
    });
  }
}
