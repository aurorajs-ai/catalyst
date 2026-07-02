/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import {
  ReportingReportCategoryDto,
  ReportingUpdateReportCategoryByIdDto,
} from '@api/reporting/report-category';
import { ReportingUpsertReportCategoryHandler } from '@app/reporting/report-category';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-category')
@Controller('reporting/report-category/upsert')
@Auth('reporting.reportCategory.upsert')
export class ReportingUpsertReportCategoryController {
  constructor(private readonly handler: ReportingUpsertReportCategoryHandler) {}

  @Post()
  @ApiOperation({ summary: 'Upsert report-category' })
  @ApiCreatedResponse({
    description: 'The record has been successfully upserted.',
    type: ReportingReportCategoryDto,
  })
  async main(
    @Body() payload: ReportingUpdateReportCategoryByIdDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
