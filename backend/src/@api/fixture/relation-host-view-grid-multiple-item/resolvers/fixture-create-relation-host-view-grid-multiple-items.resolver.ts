/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml
 */
import { FixtureCreateRelationHostViewGridMultipleItemInput } from '@api/graphql.js';
import { FixtureCreateRelationHostViewGridMultipleItemsHandler } from '@app/fixture/relation-host-view-grid-multiple-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostViewGridMultipleItem.create')
export class FixtureCreateRelationHostViewGridMultipleItemsResolver {
  constructor(private readonly handler: FixtureCreateRelationHostViewGridMultipleItemsHandler) {}

  @Mutation('fixtureCreateRelationHostViewGridMultipleItems')
  async main(
    @Args('payload') payload: FixtureCreateRelationHostViewGridMultipleItemInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
