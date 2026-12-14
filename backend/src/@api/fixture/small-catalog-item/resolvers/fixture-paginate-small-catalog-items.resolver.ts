/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { FixturePaginateSmallCatalogItemsHandler } from '@app/fixture/small-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.smallCatalogItem.get')
export class FixturePaginateSmallCatalogItemsResolver {
  constructor(private readonly handler: FixturePaginateSmallCatalogItemsHandler) {}

  @Query('fixturePaginateSmallCatalogItems')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
