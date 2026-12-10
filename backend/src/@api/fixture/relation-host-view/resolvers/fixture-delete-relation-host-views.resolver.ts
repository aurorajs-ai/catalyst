/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureRelationHostView } from '@api/graphql.js';
import { FixtureDeleteRelationHostViewsHandler } from '@app/fixture/relation-host-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostView.delete')
export class FixtureDeleteRelationHostViewsResolver {
  constructor(private readonly handler: FixtureDeleteRelationHostViewsHandler) {}

  @Mutation('fixtureDeleteRelationHostViews')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureRelationHostView[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
