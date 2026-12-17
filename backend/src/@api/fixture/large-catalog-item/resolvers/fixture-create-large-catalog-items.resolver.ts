/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureCreateLargeCatalogItemInput } from '@api/graphql.js';
import { FixtureCreateLargeCatalogItemsHandler } from '@app/fixture/large-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.largeCatalogItem.create')
export class FixtureCreateLargeCatalogItemsResolver {
  constructor(private readonly handler: FixtureCreateLargeCatalogItemsHandler) {}

  @Mutation('fixtureCreateLargeCatalogItems')
  async main(
    @Args('payload') payload: FixtureCreateLargeCatalogItemInput[],
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
