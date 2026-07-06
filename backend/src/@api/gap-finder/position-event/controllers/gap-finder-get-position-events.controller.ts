/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionEventDto } from '@api/gap-finder/position-event';
import { GapFinderGetPositionEventsHandler } from '@app/gap-finder/position-event';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] position-event')
@Controller('gap-finder/position-events/get')
@Auth('gapFinder.positionEvent.get')
export class GapFinderGetPositionEventsController {
  constructor(private readonly handler: GapFinderGetPositionEventsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get position-events according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderPositionEventDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
