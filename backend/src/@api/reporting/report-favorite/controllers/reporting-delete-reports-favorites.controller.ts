/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingReportFavoriteDto } from '@api/reporting/report-favorite';
import { ReportingDeleteReportsFavoritesHandler } from '@app/reporting/report-favorite';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-favorite')
@Controller('reporting/reports-favorites/delete')
@Auth('reporting.reportFavorite.delete')
export class ReportingDeleteReportsFavoritesController {
  constructor(private readonly handler: ReportingDeleteReportsFavoritesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete reports-favorites in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [ReportingReportFavoriteDto],
  })
  @ApiBody({ type: QueryStatement })
  @ApiQuery({ name: 'query', type: QueryStatement })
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
