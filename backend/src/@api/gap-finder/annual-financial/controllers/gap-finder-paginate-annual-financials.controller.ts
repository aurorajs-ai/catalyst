/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderPaginateAnnualFinancialsHandler } from '@app/gap-finder/annual-financial';
import { Auth } from '@aurora/decorators';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] annual-financial')
@Controller('gap-finder/annual-financials/paginate')
@Auth('gapFinder.annualFinancial.get')
export class GapFinderPaginateAnnualFinancialsController {
  constructor(private readonly handler: GapFinderPaginateAnnualFinancialsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate annual-financials' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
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
