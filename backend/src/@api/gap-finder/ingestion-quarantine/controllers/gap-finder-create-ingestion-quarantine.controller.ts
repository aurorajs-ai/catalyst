/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import {
  GapFinderCreateIngestionQuarantineDto,
  GapFinderIngestionQuarantineDto,
} from '@api/gap-finder/ingestion-quarantine';
import { GapFinderCreateIngestionQuarantineHandler } from '@app/gap-finder/ingestion-quarantine';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ingestion-quarantine')
@Controller('gap-finder/ingestion-quarantine/create')
@Auth('gapFinder.ingestionQuarantine.create')
export class GapFinderCreateIngestionQuarantineController {
  constructor(private readonly handler: GapFinderCreateIngestionQuarantineHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create ingestion-quarantine' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderIngestionQuarantineDto,
  })
  async main(
    @Body() payload: GapFinderCreateIngestionQuarantineDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
