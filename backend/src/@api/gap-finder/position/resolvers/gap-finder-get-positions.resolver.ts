/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderPosition } from '@api/graphql';
import { GapFinderGetPositionsHandler } from '@app/gap-finder/position';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.position.get')
export class GapFinderGetPositionsResolver {
  constructor(private readonly handler: GapFinderGetPositionsHandler) {}

  @Query('gapFinderGetPositions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderPosition[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
