/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancial } from '@api/graphql';
import { GapFinderGetAnnualFinancialsHandler } from '@app/gap-finder/annual-financial';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.annualFinancial.get')
export class GapFinderGetAnnualFinancialsResolver {
  constructor(private readonly handler: GapFinderGetAnnualFinancialsHandler) {}

  @Query('gapFinderGetAnnualFinancials')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderAnnualFinancial[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
