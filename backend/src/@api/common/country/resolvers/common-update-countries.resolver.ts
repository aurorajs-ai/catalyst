/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
import { CommonCountry, CommonUpdateCountriesInput } from '@api/graphql';
import { CommonUpdateCountriesHandler } from '@app/common/country';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.country.update')
export class CommonUpdateCountriesResolver {
  constructor(private readonly handler: CommonUpdateCountriesHandler) {}

  @Mutation('commonUpdateCountries')
  async main(
    @Args('payload') payload: CommonUpdateCountriesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<CommonCountry[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
