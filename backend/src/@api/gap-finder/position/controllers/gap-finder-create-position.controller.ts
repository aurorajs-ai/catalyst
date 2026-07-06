/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderCreatePositionDto, GapFinderPositionDto } from '@api/gap-finder/position';
import { GapFinderCreatePositionHandler } from '@app/gap-finder/position';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] position')
@Controller('gap-finder/position/create')
@Auth('gapFinder.position.create')
export class GapFinderCreatePositionController {
  constructor(private readonly handler: GapFinderCreatePositionHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create position' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderPositionDto,
  })
  async main(
    @Body() payload: GapFinderCreatePositionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
