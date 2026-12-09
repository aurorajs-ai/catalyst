/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCountry } from '@api/graphql.js';
import { CommonDeleteCountriesHandler } from '@app/common/country/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.country.delete')
export class CommonDeleteCountriesResolver {
  constructor(private readonly handler: CommonDeleteCountriesHandler) {}

  @Mutation('commonDeleteCountries')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<CommonCountry[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
