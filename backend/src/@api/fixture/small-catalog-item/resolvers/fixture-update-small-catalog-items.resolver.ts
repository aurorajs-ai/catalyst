/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureSmallCatalogItem, FixtureUpdateSmallCatalogItemsInput } from '@api/graphql.js';
import { FixtureUpdateSmallCatalogItemsHandler } from '@app/fixture/small-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.smallCatalogItem.update')
export class FixtureUpdateSmallCatalogItemsResolver {
  constructor(private readonly handler: FixtureUpdateSmallCatalogItemsHandler) {}

  @Mutation('fixtureUpdateSmallCatalogItems')
  async main(
    @Args('payload') payload: FixtureUpdateSmallCatalogItemsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureSmallCatalogItem[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
