/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { CommonCountry, CommonUpdateCountryByIdInput } from '@api/graphql.js';
import { CommonUpdateCountryByIdHandler } from '@app/common/country/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  Auditing,
  AuditingMeta,
  ContentLanguage,
  QueryStatement,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.country.update')
export class CommonUpdateCountryByIdResolver {
  constructor(private readonly handler: CommonUpdateCountryByIdHandler) {}

  @Mutation('commonUpdateCountryById')
  async main(
    @Args('payload') payload: CommonUpdateCountryByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<CommonCountry> {
    return await this.handler.main(payload, constraint, {
      timezone,
      meta: { contentLanguage },
      repositoryOptions: { auditing },
    });
  }
}
