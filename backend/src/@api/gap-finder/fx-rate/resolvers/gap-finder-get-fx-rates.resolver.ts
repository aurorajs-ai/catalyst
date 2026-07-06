/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRate } from '@api/graphql';
import { GapFinderGetFxRatesHandler } from '@app/gap-finder/fx-rate';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.fxRate.get')
export class GapFinderGetFxRatesResolver {
  constructor(private readonly handler: GapFinderGetFxRatesHandler) {}

  @Query('gapFinderGetFxRates')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderFxRate[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
