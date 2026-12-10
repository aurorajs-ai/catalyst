/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureRelationHostView, FixtureUpdateRelationHostViewByIdInput } from '@api/graphql.js';
import { FixtureUpdateRelationHostViewByIdHandler } from '@app/fixture/relation-host-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostView.update')
export class FixtureUpdateRelationHostViewByIdResolver {
  constructor(private readonly handler: FixtureUpdateRelationHostViewByIdHandler) {}

  @Mutation('fixtureUpdateRelationHostViewById')
  async main(
    @Args('payload') payload: FixtureUpdateRelationHostViewByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureRelationHostView> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
