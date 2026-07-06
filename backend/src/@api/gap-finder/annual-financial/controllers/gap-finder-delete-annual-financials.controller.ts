/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancialDto } from '@api/gap-finder/annual-financial';
import { GapFinderDeleteAnnualFinancialsHandler } from '@app/gap-finder/annual-financial';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] annual-financial')
@Controller('gap-finder/annual-financials/delete')
@Auth('gapFinder.annualFinancial.delete')
export class GapFinderDeleteAnnualFinancialsController {
  constructor(private readonly handler: GapFinderDeleteAnnualFinancialsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete annual-financials in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [GapFinderAnnualFinancialDto],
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
