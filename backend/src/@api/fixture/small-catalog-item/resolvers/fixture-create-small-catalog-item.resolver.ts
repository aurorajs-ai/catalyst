/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureCreateSmallCatalogItemInput, FixtureSmallCatalogItem } from '@api/graphql.js';
import { FixtureCreateSmallCatalogItemHandler } from '@app/fixture/small-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.smallCatalogItem.create')
export class FixtureCreateSmallCatalogItemResolver {
  constructor(private readonly handler: FixtureCreateSmallCatalogItemHandler) {}

  @Mutation('fixtureCreateSmallCatalogItem')
  async main(
    @Args('payload') payload: FixtureCreateSmallCatalogItemInput,
    @Timezone() timezone?: string,
  ): Promise<FixtureSmallCatalogItem> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
