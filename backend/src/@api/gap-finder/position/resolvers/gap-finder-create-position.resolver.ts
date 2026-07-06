/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderCreatePositionInput, GapFinderPosition } from '@api/graphql';
import { GapFinderCreatePositionHandler } from '@app/gap-finder/position';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.position.create')
export class GapFinderCreatePositionResolver {
  constructor(private readonly handler: GapFinderCreatePositionHandler) {}

  @Mutation('gapFinderCreatePosition')
  async main(
    @Args('payload') payload: GapFinderCreatePositionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderPosition> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
