/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderPaginateInvestmentIdeasHandler } from '@app/gap-finder/investment-idea';
import { Auth } from '@aurora/decorators';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] investment-idea')
@Controller('gap-finder/investment-ideas/paginate')
@Auth('gapFinder.investmentIdea.get')
export class GapFinderPaginateInvestmentIdeasController {
  constructor(private readonly handler: GapFinderPaginateInvestmentIdeasHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate investment-ideas' })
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
