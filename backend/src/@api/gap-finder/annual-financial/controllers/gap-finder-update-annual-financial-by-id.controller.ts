/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import {
  GapFinderAnnualFinancialDto,
  GapFinderUpdateAnnualFinancialByIdDto,
} from '@api/gap-finder/annual-financial';
import { GapFinderUpdateAnnualFinancialByIdHandler } from '@app/gap-finder/annual-financial';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] annual-financial')
@Controller('gap-finder/annual-financial/update')
@Auth('gapFinder.annualFinancial.update')
export class GapFinderUpdateAnnualFinancialByIdController {
  constructor(private readonly handler: GapFinderUpdateAnnualFinancialByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update annual-financial by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderAnnualFinancialDto,
  })
  async main(
    @Body() payload: GapFinderUpdateAnnualFinancialByIdDto,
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
