/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItem } from '@api/graphql.js';
import { FixtureGetLargeCatalogItemsHandler } from '@app/fixture/large-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.largeCatalogItem.get')
export class FixtureGetLargeCatalogItemsResolver {
  constructor(private readonly handler: FixtureGetLargeCatalogItemsHandler) {}

  @Query('fixtureGetLargeCatalogItems')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FixtureLargeCatalogItem[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
