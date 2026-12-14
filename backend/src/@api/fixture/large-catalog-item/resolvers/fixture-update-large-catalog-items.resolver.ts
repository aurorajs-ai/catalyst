/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItem, FixtureUpdateLargeCatalogItemsInput } from '@api/graphql.js';
import { FixtureUpdateLargeCatalogItemsHandler } from '@app/fixture/large-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.largeCatalogItem.update')
export class FixtureUpdateLargeCatalogItemsResolver {
  constructor(private readonly handler: FixtureUpdateLargeCatalogItemsHandler) {}

  @Mutation('fixtureUpdateLargeCatalogItems')
  async main(
    @Args('payload') payload: FixtureUpdateLargeCatalogItemsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureLargeCatalogItem[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
