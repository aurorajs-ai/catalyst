/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCreateCountryInput } from '@api/graphql.js';
import { CommonCreateCountriesHandler } from '@app/common/country/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.country.create')
export class CommonCreateCountriesResolver {
  constructor(private readonly handler: CommonCreateCountriesHandler) {}

  @Mutation('commonCreateCountries')
  async main(
    @Args('payload') payload: CommonCreateCountryInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
