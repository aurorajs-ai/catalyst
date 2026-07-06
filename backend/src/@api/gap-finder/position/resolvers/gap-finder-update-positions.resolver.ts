/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderPosition, GapFinderUpdatePositionsInput } from '@api/graphql';
import { GapFinderUpdatePositionsHandler } from '@app/gap-finder/position';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.position.update')
export class GapFinderUpdatePositionsResolver {
  constructor(private readonly handler: GapFinderUpdatePositionsHandler) {}

  @Mutation('gapFinderUpdatePositions')
  async main(
    @Args('payload') payload: GapFinderUpdatePositionsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderPosition[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
