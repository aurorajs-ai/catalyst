/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderCreatePositionEventInput, GapFinderPositionEvent } from '@api/graphql';
import { GapFinderCreatePositionEventHandler } from '@app/gap-finder/position-event';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.positionEvent.create')
export class GapFinderCreatePositionEventResolver {
  constructor(private readonly handler: GapFinderCreatePositionEventHandler) {}

  @Mutation('gapFinderCreatePositionEvent')
  async main(
    @Args('payload') payload: GapFinderCreatePositionEventInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderPositionEvent> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
