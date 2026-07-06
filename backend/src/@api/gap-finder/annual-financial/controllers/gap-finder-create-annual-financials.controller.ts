/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import {
  GapFinderAnnualFinancialDto,
  GapFinderCreateAnnualFinancialDto,
} from '@api/gap-finder/annual-financial';
import { GapFinderCreateAnnualFinancialsHandler } from '@app/gap-finder/annual-financial';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] annual-financial')
@Controller('gap-finder/annual-financials/create')
@Auth('gapFinder.annualFinancial.create')
export class GapFinderCreateAnnualFinancialsController {
  constructor(private readonly handler: GapFinderCreateAnnualFinancialsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create annual-financials in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderAnnualFinancialDto],
  })
  @ApiBody({ type: [GapFinderCreateAnnualFinancialDto] })
  async main(
    @Body() payload: GapFinderCreateAnnualFinancialDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
