/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingReportDto } from '@api/reporting/report/index.js';
import { ReportingGetReportsHandler } from '@app/reporting/report/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report')
@Controller('reporting/reports/get')
@Auth('reporting.report.get')
export class ReportingGetReportsController {
  constructor(private readonly handler: ReportingGetReportsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get reports according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ReportingReportDto],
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
