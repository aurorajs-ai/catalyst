/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import {
  GapFinderCreateIngestionQuarantineDto,
  GapFinderIngestionQuarantineDto,
} from '@api/gap-finder/ingestion-quarantine';
import { GapFinderCreateIngestionQuarantinesHandler } from '@app/gap-finder/ingestion-quarantine';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ingestion-quarantine')
@Controller('gap-finder/ingestion-quarantines/create')
@Auth('gapFinder.ingestionQuarantine.create')
export class GapFinderCreateIngestionQuarantinesController {
  constructor(private readonly handler: GapFinderCreateIngestionQuarantinesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create ingestion-quarantines in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderIngestionQuarantineDto],
  })
  @ApiBody({ type: [GapFinderCreateIngestionQuarantineDto] })
  async main(
    @Body() payload: GapFinderCreateIngestionQuarantineDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
