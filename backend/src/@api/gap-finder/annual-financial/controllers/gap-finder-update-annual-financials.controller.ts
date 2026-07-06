/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import {
  GapFinderAnnualFinancialDto,
  GapFinderUpdateAnnualFinancialsDto,
} from '@api/gap-finder/annual-financial';
import { GapFinderUpdateAnnualFinancialsHandler } from '@app/gap-finder/annual-financial';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] annual-financial')
@Controller('gap-finder/annual-financials/update')
@Auth('gapFinder.annualFinancial.update')
export class GapFinderUpdateAnnualFinancialsController {
  constructor(private readonly handler: GapFinderUpdateAnnualFinancialsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update annual-financials' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderAnnualFinancialDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateAnnualFinancialsDto,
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
