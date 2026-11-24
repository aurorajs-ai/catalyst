/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { CommonPaginateCountriesHandler } from '@app/common/country/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.country.get')
export class CommonPaginateCountriesResolver {
  constructor(private readonly handler: CommonPaginateCountriesHandler) {}

  @Query('commonPaginateCountries')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
