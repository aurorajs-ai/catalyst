/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderCreatePositionDto, GapFinderPositionDto } from '@api/gap-finder/position';
import { GapFinderCreatePositionsHandler } from '@app/gap-finder/position';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] position')
@Controller('gap-finder/positions/create')
@Auth('gapFinder.position.create')
export class GapFinderCreatePositionsController {
  constructor(private readonly handler: GapFinderCreatePositionsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create positions in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderPositionDto],
  })
  @ApiBody({ type: [GapFinderCreatePositionDto] })
  async main(
    @Body() payload: GapFinderCreatePositionDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
