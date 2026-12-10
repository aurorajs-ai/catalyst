/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml
 */
import { FixtureRelationHostViewGridMultipleItem } from '@api/graphql.js';
import { FixtureDeleteRelationHostViewGridMultipleItemsHandler } from '@app/fixture/relation-host-view-grid-multiple-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.relationHostViewGridMultipleItem.delete')
export class FixtureDeleteRelationHostViewGridMultipleItemsResolver {
  constructor(private readonly handler: FixtureDeleteRelationHostViewGridMultipleItemsHandler) {}

  @Mutation('fixtureDeleteRelationHostViewGridMultipleItems')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureRelationHostViewGridMultipleItem[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
