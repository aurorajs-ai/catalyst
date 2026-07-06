/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { GapFinderIngestionQuarantineDto } from '@api/gap-finder/ingestion-quarantine';
import { GapFinderDeleteIngestionQuarantinesHandler } from '@app/gap-finder/ingestion-quarantine';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ingestion-quarantine')
@Controller('gap-finder/ingestion-quarantines/delete')
@Auth('gapFinder.ingestionQuarantine.delete')
export class GapFinderDeleteIngestionQuarantinesController {
  constructor(private readonly handler: GapFinderDeleteIngestionQuarantinesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete ingestion-quarantines in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [GapFinderIngestionQuarantineDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
