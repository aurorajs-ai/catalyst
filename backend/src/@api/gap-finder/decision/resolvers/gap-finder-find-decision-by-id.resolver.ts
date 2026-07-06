/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderDecision } from '@api/graphql';
import { GapFinderFindDecisionByIdHandler } from '@app/gap-finder/decision';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.decision.get')
export class GapFinderFindDecisionByIdResolver {
  constructor(private readonly handler: GapFinderFindDecisionByIdHandler) {}

  @Query('gapFinderFindDecisionById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderDecision> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
