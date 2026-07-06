/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionEventDto } from '@api/gap-finder/position-event';
import { GapFinderDeletePositionEventsHandler } from '@app/gap-finder/position-event';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] position-event')
@Controller('gap-finder/position-events/delete')
@Auth('gapFinder.positionEvent.delete')
export class GapFinderDeletePositionEventsController {
  constructor(private readonly handler: GapFinderDeletePositionEventsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete position-events in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [GapFinderPositionEventDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
