/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderAnalystEstimate } from '@api/graphql';
import { GapFinderGetAnalystEstimatesHandler } from '@app/gap-finder/analyst-estimate';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.analystEstimate.get')
export class GapFinderGetAnalystEstimatesResolver {
  constructor(private readonly handler: GapFinderGetAnalystEstimatesHandler) {}

  @Query('gapFinderGetAnalystEstimates')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderAnalystEstimate[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
