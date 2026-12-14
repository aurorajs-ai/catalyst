/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItem, FixtureUpdateLargeCatalogItemByIdInput } from '@api/graphql.js';
import { FixtureUpdateLargeCatalogItemByIdHandler } from '@app/fixture/large-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.largeCatalogItem.update')
export class FixtureUpdateLargeCatalogItemByIdResolver {
  constructor(private readonly handler: FixtureUpdateLargeCatalogItemByIdHandler) {}

  @Mutation('fixtureUpdateLargeCatalogItemById')
  async main(
    @Args('payload') payload: FixtureUpdateLargeCatalogItemByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureLargeCatalogItem> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
