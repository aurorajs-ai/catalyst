/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import {
  ReportingReportCategoryDto,
  ReportingUpdateReportCategoriesDto,
} from '@api/reporting/report-category/index.js';
import { ReportingUpdateReportCategoriesHandler } from '@app/reporting/report-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-category')
@Controller('reporting/report-categories/update')
@Auth('reporting.reportCategory.update')
export class ReportingUpdateReportCategoriesController {
  constructor(private readonly handler: ReportingUpdateReportCategoriesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update report-categories' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ReportingReportCategoryDto,
  })
  async main(
    @Body('payload') payload: ReportingUpdateReportCategoriesDto,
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
