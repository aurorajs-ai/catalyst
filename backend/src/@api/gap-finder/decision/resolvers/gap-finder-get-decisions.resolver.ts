/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderDecision } from '@api/graphql';
import { GapFinderGetDecisionsHandler } from '@app/gap-finder/decision';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.decision.get')
export class GapFinderGetDecisionsResolver {
  constructor(private readonly handler: GapFinderGetDecisionsHandler) {}

  @Query('gapFinderGetDecisions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderDecision[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
