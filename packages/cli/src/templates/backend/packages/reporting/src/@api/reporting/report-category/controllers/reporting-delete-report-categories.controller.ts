/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingReportCategoryDto } from '@api/reporting/report-category/index.js';
import { ReportingDeleteReportCategoriesHandler } from '@app/reporting/report-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-category')
@Controller('reporting/report-categories/delete')
@Auth('reporting.reportCategory.delete')
export class ReportingDeleteReportCategoriesController {
  constructor(private readonly handler: ReportingDeleteReportCategoriesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete report-categories in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [ReportingReportCategoryDto],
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
