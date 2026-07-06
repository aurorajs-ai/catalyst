/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRate } from '@api/graphql';
import { GapFinderFindFxRateByIdHandler } from '@app/gap-finder/fx-rate';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.fxRate.get')
export class GapFinderFindFxRateByIdResolver {
  constructor(private readonly handler: GapFinderFindFxRateByIdHandler) {}

  @Query('gapFinderFindFxRateById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderFxRate> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
