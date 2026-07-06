/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import {
  GapFinderAnalystEstimateDto,
  GapFinderCreateAnalystEstimateDto,
} from '@api/gap-finder/analyst-estimate';
import { GapFinderCreateAnalystEstimateHandler } from '@app/gap-finder/analyst-estimate';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] analyst-estimate')
@Controller('gap-finder/analyst-estimate/create')
@Auth('gapFinder.analystEstimate.create')
export class GapFinderCreateAnalystEstimateController {
  constructor(private readonly handler: GapFinderCreateAnalystEstimateHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create analyst-estimate' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderAnalystEstimateDto,
  })
  async main(
    @Body() payload: GapFinderCreateAnalystEstimateDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
