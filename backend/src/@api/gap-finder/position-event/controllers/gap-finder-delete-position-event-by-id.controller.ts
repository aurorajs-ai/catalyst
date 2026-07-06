/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { GapFinderPositionEventDto } from '@api/gap-finder/position-event';
import { GapFinderDeletePositionEventByIdHandler } from '@app/gap-finder/position-event';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] position-event')
@Controller('gap-finder/position-event/delete')
@Auth('gapFinder.positionEvent.delete')
export class GapFinderDeletePositionEventByIdController {
  constructor(private readonly handler: GapFinderDeletePositionEventByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete position-event by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderPositionEventDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
