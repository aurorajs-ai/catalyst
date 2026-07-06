/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { GapFinderIngestionQuarantineDto } from '@api/gap-finder/ingestion-quarantine';
import { GapFinderDeleteIngestionQuarantineByIdHandler } from '@app/gap-finder/ingestion-quarantine';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ingestion-quarantine')
@Controller('gap-finder/ingestion-quarantine/delete')
@Auth('gapFinder.ingestionQuarantine.delete')
export class GapFinderDeleteIngestionQuarantineByIdController {
  constructor(private readonly handler: GapFinderDeleteIngestionQuarantineByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete ingestion-quarantine by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderIngestionQuarantineDto,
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
