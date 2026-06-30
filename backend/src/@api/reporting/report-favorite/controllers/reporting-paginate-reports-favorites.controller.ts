/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingPaginateReportsFavoritesHandler } from '@app/reporting/report-favorite';
import { Auth } from '@aurora/decorators';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-favorite')
@Controller('reporting/reports-favorites/paginate')
@Auth('reporting.reportFavorite.get')
export class ReportingPaginateReportsFavoritesController {
  constructor(private readonly handler: ReportingPaginateReportsFavoritesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate reports-favorites' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: QueryStatement })
  @ApiQuery({ name: 'constraint', type: QueryStatement })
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
