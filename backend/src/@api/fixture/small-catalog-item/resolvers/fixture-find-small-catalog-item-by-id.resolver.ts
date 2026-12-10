/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureSmallCatalogItem } from '@api/graphql.js';
import { FixtureFindSmallCatalogItemByIdHandler } from '@app/fixture/small-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.smallCatalogItem.get')
export class FixtureFindSmallCatalogItemByIdResolver {
  constructor(private readonly handler: FixtureFindSmallCatalogItemByIdHandler) {}

  @Query('fixtureFindSmallCatalogItemById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FixtureSmallCatalogItem> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
