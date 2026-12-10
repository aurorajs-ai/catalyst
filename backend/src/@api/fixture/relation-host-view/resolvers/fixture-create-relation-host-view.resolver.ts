/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { FixtureCreateRelationHostViewInput, FixtureRelationHostView } from '@api/graphql.js';
import { FixtureCreateRelationHostViewHandler } from '@app/fixture/relation-host-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostView.create')
export class FixtureCreateRelationHostViewResolver {
  constructor(private readonly handler: FixtureCreateRelationHostViewHandler) {}

  @Mutation('fixtureCreateRelationHostView')
  async main(
    @Args('payload') payload: FixtureCreateRelationHostViewInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureRelationHostView> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
