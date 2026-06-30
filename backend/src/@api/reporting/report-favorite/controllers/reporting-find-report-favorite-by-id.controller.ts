/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingReportFavoriteDto } from '@api/reporting/report-favorite';
import { ReportingFindReportFavoriteByIdHandler } from '@app/reporting/report-favorite';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-favorite')
@Controller('reporting/report-favorite/find')
@Auth('reporting.reportFavorite.get')
export class ReportingFindReportFavoriteByIdController {
  constructor(private readonly handler: ReportingFindReportFavoriteByIdHandler) {}

  @Post(':reportId/:accountId')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find report-favorite by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ReportingReportFavoriteDto,
  })
  async main(
    @Param('reportId') reportId: string,
    @Param('accountId') accountId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(reportId, accountId, constraint, {
      timezone,
    });
  }
}
