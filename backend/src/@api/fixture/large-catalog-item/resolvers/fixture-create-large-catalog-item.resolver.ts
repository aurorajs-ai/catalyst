/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureCreateLargeCatalogItemInput, FixtureLargeCatalogItem } from '@api/graphql.js';
import { FixtureCreateLargeCatalogItemHandler } from '@app/fixture/large-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.largeCatalogItem.create')
export class FixtureCreateLargeCatalogItemResolver {
  constructor(private readonly handler: FixtureCreateLargeCatalogItemHandler) {}

  @Mutation('fixtureCreateLargeCatalogItem')
  async main(
    @Args('payload') payload: FixtureCreateLargeCatalogItemInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureLargeCatalogItem> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
