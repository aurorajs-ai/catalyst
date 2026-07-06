/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompany } from '@api/graphql';
import { GapFinderGetCompaniesHandler } from '@app/gap-finder/company';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.company.get')
export class GapFinderGetCompaniesResolver {
  constructor(private readonly handler: GapFinderGetCompaniesHandler) {}

  @Query('gapFinderGetCompanies')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderCompany[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
