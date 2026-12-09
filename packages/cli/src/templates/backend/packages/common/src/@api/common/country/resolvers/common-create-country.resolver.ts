/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCountry, CommonCreateCountryInput } from '@api/graphql.js';
import { CommonCreateCountryHandler } from '@app/common/country/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, ContentLanguage, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.country.create')
export class CommonCreateCountryResolver {
  constructor(private readonly handler: CommonCreateCountryHandler) {}

  @Mutation('commonCreateCountry')
  async main(
    @Args('payload') payload: CommonCreateCountryInput,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<CommonCountry> {
    return await this.handler.main(payload, {
      timezone,
      meta: { contentLanguage },
      repositoryOptions: { auditing },
    });
  }
}
