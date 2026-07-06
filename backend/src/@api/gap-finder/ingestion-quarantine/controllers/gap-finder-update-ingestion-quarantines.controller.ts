/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import {
  GapFinderIngestionQuarantineDto,
  GapFinderUpdateIngestionQuarantinesDto,
} from '@api/gap-finder/ingestion-quarantine';
import { GapFinderUpdateIngestionQuarantinesHandler } from '@app/gap-finder/ingestion-quarantine';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ingestion-quarantine')
@Controller('gap-finder/ingestion-quarantines/update')
@Auth('gapFinder.ingestionQuarantine.update')
export class GapFinderUpdateIngestionQuarantinesController {
  constructor(private readonly handler: GapFinderUpdateIngestionQuarantinesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update ingestion-quarantines' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderIngestionQuarantineDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateIngestionQuarantinesDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
