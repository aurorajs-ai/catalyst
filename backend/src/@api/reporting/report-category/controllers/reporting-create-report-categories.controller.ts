/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import {
  ReportingCreateReportCategoryDto,
  ReportingReportCategoryDto,
} from '@api/reporting/report-category';
import { ReportingCreateReportCategoriesHandler } from '@app/reporting/report-category';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-category')
@Controller('reporting/report-categories/create')
@Auth('reporting.reportCategory.create')
export class ReportingCreateReportCategoriesController {
  constructor(private readonly handler: ReportingCreateReportCategoriesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create report-categories in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [ReportingReportCategoryDto],
  })
  @ApiBody({ type: [ReportingCreateReportCategoryDto] })
  async main(
    @Body() payload: ReportingCreateReportCategoryDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
