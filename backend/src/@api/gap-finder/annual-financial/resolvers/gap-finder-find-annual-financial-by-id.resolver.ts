/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancial } from '@api/graphql';
import { GapFinderFindAnnualFinancialByIdHandler } from '@app/gap-finder/annual-financial';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.annualFinancial.get')
export class GapFinderFindAnnualFinancialByIdResolver {
  constructor(private readonly handler: GapFinderFindAnnualFinancialByIdHandler) {}

  @Query('gapFinderFindAnnualFinancialById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderAnnualFinancial> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
