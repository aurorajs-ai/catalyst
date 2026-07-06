/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import {
  GapFinderCreatePositionEventDto,
  GapFinderPositionEventDto,
} from '@api/gap-finder/position-event';
import { GapFinderCreatePositionEventHandler } from '@app/gap-finder/position-event';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] position-event')
@Controller('gap-finder/position-event/create')
@Auth('gapFinder.positionEvent.create')
export class GapFinderCreatePositionEventController {
  constructor(private readonly handler: GapFinderCreatePositionEventHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create position-event' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderPositionEventDto,
  })
  async main(
    @Body() payload: GapFinderCreatePositionEventDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
