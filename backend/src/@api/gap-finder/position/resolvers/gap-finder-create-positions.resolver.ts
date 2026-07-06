/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderCreatePositionInput } from '@api/graphql';
import { GapFinderCreatePositionsHandler } from '@app/gap-finder/position';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.position.create')
export class GapFinderCreatePositionsResolver {
  constructor(private readonly handler: GapFinderCreatePositionsHandler) {}

  @Mutation('gapFinderCreatePositions')
  async main(
    @Args('payload') payload: GapFinderCreatePositionInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
