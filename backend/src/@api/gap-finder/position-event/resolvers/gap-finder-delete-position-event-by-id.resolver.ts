/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionEvent } from '@api/graphql';
import { GapFinderDeletePositionEventByIdHandler } from '@app/gap-finder/position-event';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.positionEvent.delete')
export class GapFinderDeletePositionEventByIdResolver {
  constructor(private readonly handler: GapFinderDeletePositionEventByIdHandler) {}

  @Mutation('gapFinderDeletePositionEventById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderPositionEvent> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
