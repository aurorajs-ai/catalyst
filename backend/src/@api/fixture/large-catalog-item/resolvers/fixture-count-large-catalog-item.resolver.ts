/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureCountLargeCatalogItemHandler } from '@app/fixture/large-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.largeCatalogItem.get')
export class FixtureCountLargeCatalogItemResolver {
  constructor(private readonly handler: FixtureCountLargeCatalogItemHandler) {}

  @Query('fixtureCountLargeCatalogItem')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<number> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
