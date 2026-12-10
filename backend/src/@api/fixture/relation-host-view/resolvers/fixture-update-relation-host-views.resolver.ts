/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureRelationHostView, FixtureUpdateRelationHostViewsInput } from '@api/graphql.js';
import { FixtureUpdateRelationHostViewsHandler } from '@app/fixture/relation-host-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostView.update')
export class FixtureUpdateRelationHostViewsResolver {
  constructor(private readonly handler: FixtureUpdateRelationHostViewsHandler) {}

  @Mutation('fixtureUpdateRelationHostViews')
  async main(
    @Args('payload') payload: FixtureUpdateRelationHostViewsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureRelationHostView[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
