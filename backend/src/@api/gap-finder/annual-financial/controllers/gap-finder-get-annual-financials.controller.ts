/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancialDto } from '@api/gap-finder/annual-financial';
import { GapFinderGetAnnualFinancialsHandler } from '@app/gap-finder/annual-financial';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] annual-financial')
@Controller('gap-finder/annual-financials/get')
@Auth('gapFinder.annualFinancial.get')
export class GapFinderGetAnnualFinancialsController {
  constructor(private readonly handler: GapFinderGetAnnualFinancialsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get annual-financials according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderAnnualFinancialDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
