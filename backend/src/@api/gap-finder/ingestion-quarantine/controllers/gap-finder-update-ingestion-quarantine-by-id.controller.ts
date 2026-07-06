/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import {
  GapFinderIngestionQuarantineDto,
  GapFinderUpdateIngestionQuarantineByIdDto,
} from '@api/gap-finder/ingestion-quarantine';
import { GapFinderUpdateIngestionQuarantineByIdHandler } from '@app/gap-finder/ingestion-quarantine';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ingestion-quarantine')
@Controller('gap-finder/ingestion-quarantine/update')
@Auth('gapFinder.ingestionQuarantine.update')
export class GapFinderUpdateIngestionQuarantineByIdController {
  constructor(private readonly handler: GapFinderUpdateIngestionQuarantineByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update ingestion-quarantine by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderIngestionQuarantineDto,
  })
  async main(
    @Body() payload: GapFinderUpdateIngestionQuarantineByIdDto,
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
