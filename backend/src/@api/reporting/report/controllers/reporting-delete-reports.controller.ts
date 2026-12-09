/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingReportDto } from '@api/reporting/report/index.js';
import { ReportingDeleteReportsHandler } from '@app/reporting/report/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report')
@Controller('reporting/reports/delete')
@Auth('reporting.report.delete')
export class ReportingDeleteReportsController {
  constructor(private readonly handler: ReportingDeleteReportsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete reports in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [ReportingReportDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
