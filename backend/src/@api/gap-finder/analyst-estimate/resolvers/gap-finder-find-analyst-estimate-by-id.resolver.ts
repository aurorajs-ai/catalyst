/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderAnalystEstimate } from '@api/graphql';
import { GapFinderFindAnalystEstimateByIdHandler } from '@app/gap-finder/analyst-estimate';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.analystEstimate.get')
export class GapFinderFindAnalystEstimateByIdResolver {
  constructor(private readonly handler: GapFinderFindAnalystEstimateByIdHandler) {}

  @Query('gapFinderFindAnalystEstimateById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderAnalystEstimate> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
