/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionEvent, GapFinderUpdatePositionEventByIdInput } from '@api/graphql';
import { GapFinderUpdatePositionEventByIdHandler } from '@app/gap-finder/position-event';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.positionEvent.update')
export class GapFinderUpdatePositionEventByIdResolver {
  constructor(private readonly handler: GapFinderUpdatePositionEventByIdHandler) {}

  @Mutation('gapFinderUpdatePositionEventById')
  async main(
    @Args('payload') payload: GapFinderUpdatePositionEventByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderPositionEvent> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
