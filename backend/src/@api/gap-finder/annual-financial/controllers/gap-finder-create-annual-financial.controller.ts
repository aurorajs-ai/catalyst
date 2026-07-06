/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import {
  GapFinderAnnualFinancialDto,
  GapFinderCreateAnnualFinancialDto,
} from '@api/gap-finder/annual-financial';
import { GapFinderCreateAnnualFinancialHandler } from '@app/gap-finder/annual-financial';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] annual-financial')
@Controller('gap-finder/annual-financial/create')
@Auth('gapFinder.annualFinancial.create')
export class GapFinderCreateAnnualFinancialController {
  constructor(private readonly handler: GapFinderCreateAnnualFinancialHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create annual-financial' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderAnnualFinancialDto,
  })
  async main(
    @Body() payload: GapFinderCreateAnnualFinancialDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
