/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingReportDto, ReportingUpdateReportByIdDto } from '@api/reporting/report/index.js';
import { ReportingUpdateReportByIdHandler } from '@app/reporting/report/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report')
@Controller('reporting/report/update')
@Auth('reporting.report.update')
export class ReportingUpdateReportByIdController {
  constructor(private readonly handler: ReportingUpdateReportByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update report by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ReportingReportDto,
  })
  async main(
    @Body() payload: ReportingUpdateReportByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
