/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureCreateSmallCatalogItemInput } from '@api/graphql.js';
import { FixtureCreateSmallCatalogItemsHandler } from '@app/fixture/small-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.smallCatalogItem.create')
export class FixtureCreateSmallCatalogItemsResolver {
  constructor(private readonly handler: FixtureCreateSmallCatalogItemsHandler) {}

  @Mutation('fixtureCreateSmallCatalogItems')
  async main(
    @Args('payload') payload: FixtureCreateSmallCatalogItemInput[],
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
