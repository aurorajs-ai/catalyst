/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import {
  ReportingCreateReportCategoryDto,
  ReportingReportCategoryDto,
} from '@api/reporting/report-category/index.js';
import { ReportingCreateReportCategoryHandler } from '@app/reporting/report-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-category')
@Controller('reporting/report-category/create')
@Auth('reporting.reportCategory.create')
export class ReportingCreateReportCategoryController {
  constructor(private readonly handler: ReportingCreateReportCategoryHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create report-category' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ReportingReportCategoryDto,
  })
  async main(
    @Body() payload: ReportingCreateReportCategoryDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
