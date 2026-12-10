/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { FixtureMaxSmallCatalogItemHandler } from '@app/fixture/small-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.smallCatalogItem.get')
export class FixtureMaxSmallCatalogItemResolver {
  constructor(private readonly handler: FixtureMaxSmallCatalogItemHandler) {}

  @Query('fixtureMaxSmallCatalogItem')
  async main(
    @Args('field') field: string,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<number> {
    return await this.handler.main(field, queryStatement, constraint, {
      timezone,
    });
  }
}
