/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureCreateRelationHostViewInput } from '@api/graphql.js';
import { FixtureCreateRelationHostViewsHandler } from '@app/fixture/relation-host-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostView.create')
export class FixtureCreateRelationHostViewsResolver {
  constructor(private readonly handler: FixtureCreateRelationHostViewsHandler) {}

  @Mutation('fixtureCreateRelationHostViews')
  async main(
    @Args('payload') payload: FixtureCreateRelationHostViewInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
