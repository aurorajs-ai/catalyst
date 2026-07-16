/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
import { CommonCountry } from '@api/graphql';
import { CommonAdministrativeAreasCountryHandler } from '@app/common/country';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('common.country.get')
export class CommonAdministrativeAreasCountryResolver {
  constructor(private readonly handler: CommonAdministrativeAreasCountryHandler) {}

  @Query('commonAdministrativeAreasCountry')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<CommonCountry[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
