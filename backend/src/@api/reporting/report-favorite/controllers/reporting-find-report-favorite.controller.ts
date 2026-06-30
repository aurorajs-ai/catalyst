/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingReportFavoriteDto } from '@api/reporting/report-favorite';
import { ReportingFindReportFavoriteHandler } from '@app/reporting/report-favorite';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-favorite')
@Controller('reporting/report-favorite/find')
@Auth('reporting.reportFavorite.get')
export class ReportingFindReportFavoriteController {
  constructor(private readonly handler: ReportingFindReportFavoriteHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find report-favorite according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ReportingReportFavoriteDto,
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
