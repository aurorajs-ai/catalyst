/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingCreateReportDto, ReportingReportDto } from '@api/reporting/report/index.js';
import { ReportingCreateReportHandler } from '@app/reporting/report/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report')
@Controller('reporting/report/create')
@Auth('reporting.report.create')
export class ReportingCreateReportController {
  constructor(private readonly handler: ReportingCreateReportHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create report' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ReportingReportDto,
  })
  async main(
    @Body() payload: ReportingCreateReportDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
