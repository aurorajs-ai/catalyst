/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderAnalystEstimateDto } from '@api/gap-finder/analyst-estimate';
import { GapFinderDeleteAnalystEstimatesHandler } from '@app/gap-finder/analyst-estimate';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] analyst-estimate')
@Controller('gap-finder/analyst-estimates/delete')
@Auth('gapFinder.analystEstimate.delete')
export class GapFinderDeleteAnalystEstimatesController {
  constructor(private readonly handler: GapFinderDeleteAnalystEstimatesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete analyst-estimates in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [GapFinderAnalystEstimateDto],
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
