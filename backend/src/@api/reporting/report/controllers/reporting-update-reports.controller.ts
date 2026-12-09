/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingReportDto, ReportingUpdateReportsDto } from '@api/reporting/report/index.js';
import { ReportingUpdateReportsHandler } from '@app/reporting/report/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report')
@Controller('reporting/reports/update')
@Auth('reporting.report.update')
export class ReportingUpdateReportsController {
  constructor(private readonly handler: ReportingUpdateReportsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update reports' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ReportingReportDto,
  })
  async main(
    @Body('payload') payload: ReportingUpdateReportsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
