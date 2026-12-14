/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureSmallCatalogItem, FixtureUpdateSmallCatalogItemByIdInput } from '@api/graphql.js';
import { FixtureUpdateSmallCatalogItemByIdHandler } from '@app/fixture/small-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.smallCatalogItem.update')
export class FixtureUpdateSmallCatalogItemByIdResolver {
  constructor(private readonly handler: FixtureUpdateSmallCatalogItemByIdHandler) {}

  @Mutation('fixtureUpdateSmallCatalogItemById')
  async main(
    @Args('payload') payload: FixtureUpdateSmallCatalogItemByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureSmallCatalogItem> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
