/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingReportFavoriteDto } from '@api/reporting/report-favorite';
import { ReportingDeleteReportFavoriteByIdHandler } from '@app/reporting/report-favorite';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-favorite')
@Controller('reporting/report-favorite/delete')
@Auth('reporting.reportFavorite.delete')
export class ReportingDeleteReportFavoriteByIdController {
  constructor(private readonly handler: ReportingDeleteReportFavoriteByIdHandler) {}

  @Delete(':reportId/:accountId')
  @ApiOperation({ summary: 'Delete report-favorite by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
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
