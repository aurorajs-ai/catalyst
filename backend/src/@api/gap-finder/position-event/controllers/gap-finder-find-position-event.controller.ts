/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionEventDto } from '@api/gap-finder/position-event';
import { GapFinderFindPositionEventHandler } from '@app/gap-finder/position-event';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] position-event')
@Controller('gap-finder/position-event/find')
@Auth('gapFinder.positionEvent.get')
export class GapFinderFindPositionEventController {
  constructor(private readonly handler: GapFinderFindPositionEventHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find position-event according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: GapFinderPositionEventDto,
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
