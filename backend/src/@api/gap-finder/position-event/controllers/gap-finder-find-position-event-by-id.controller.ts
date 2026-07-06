/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionEventDto } from '@api/gap-finder/position-event';
import { GapFinderFindPositionEventByIdHandler } from '@app/gap-finder/position-event';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] position-event')
@Controller('gap-finder/position-event/find')
@Auth('gapFinder.positionEvent.get')
export class GapFinderFindPositionEventByIdController {
  constructor(private readonly handler: GapFinderFindPositionEventByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find position-event by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderPositionEventDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
