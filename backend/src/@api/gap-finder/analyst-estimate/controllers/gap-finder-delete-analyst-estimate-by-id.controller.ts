/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderAnalystEstimateDto } from '@api/gap-finder/analyst-estimate';
import { GapFinderDeleteAnalystEstimateByIdHandler } from '@app/gap-finder/analyst-estimate';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] analyst-estimate')
@Controller('gap-finder/analyst-estimate/delete')
@Auth('gapFinder.analystEstimate.delete')
export class GapFinderDeleteAnalystEstimateByIdController {
  constructor(private readonly handler: GapFinderDeleteAnalystEstimateByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete analyst-estimate by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderAnalystEstimateDto,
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
