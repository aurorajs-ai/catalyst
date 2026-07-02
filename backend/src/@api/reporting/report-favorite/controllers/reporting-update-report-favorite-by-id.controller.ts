/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import {
  ReportingReportFavoriteDto,
  ReportingUpdateReportFavoriteByIdDto,
} from '@api/reporting/report-favorite';
import { ReportingUpdateReportFavoriteByIdHandler } from '@app/reporting/report-favorite';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-favorite')
@Controller('reporting/report-favorite/update')
@Auth('reporting.reportFavorite.update')
export class ReportingUpdateReportFavoriteByIdController {
  constructor(private readonly handler: ReportingUpdateReportFavoriteByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update report-favorite by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ReportingReportFavoriteDto,
  })
  async main(
    @Body() payload: ReportingUpdateReportFavoriteByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
