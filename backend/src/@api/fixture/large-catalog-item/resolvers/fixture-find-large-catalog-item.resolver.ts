/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItem } from '@api/graphql.js';
import { FixtureFindLargeCatalogItemHandler } from '@app/fixture/large-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.largeCatalogItem.get')
export class FixtureFindLargeCatalogItemResolver {
  constructor(private readonly handler: FixtureFindLargeCatalogItemHandler) {}

  @Query('fixtureFindLargeCatalogItem')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FixtureLargeCatalogItem> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
