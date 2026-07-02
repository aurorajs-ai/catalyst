/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingReportCategoryDto } from '@api/reporting/report-category';
import { ReportingDeleteReportCategoriesHandler } from '@app/reporting/report-category';
import { Auth } from '@aurora/decorators';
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
  @ApiBody({ type: QueryStatement })
  @ApiQuery({ name: 'query', type: QueryStatement })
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
