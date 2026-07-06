/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import {
  GapFinderPositionEventDto,
  GapFinderUpdatePositionEventByIdDto,
} from '@api/gap-finder/position-event';
import { GapFinderUpdatePositionEventByIdHandler } from '@app/gap-finder/position-event';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] position-event')
@Controller('gap-finder/position-event/update')
@Auth('gapFinder.positionEvent.update')
export class GapFinderUpdatePositionEventByIdController {
  constructor(private readonly handler: GapFinderUpdatePositionEventByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update position-event by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderPositionEventDto,
  })
  async main(
    @Body() payload: GapFinderUpdatePositionEventByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
