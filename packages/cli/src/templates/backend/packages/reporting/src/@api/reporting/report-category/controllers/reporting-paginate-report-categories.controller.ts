/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingPaginateReportCategoriesHandler } from '@app/reporting/report-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-category')
@Controller('reporting/report-categories/paginate')
@Auth('reporting.reportCategory.get')
export class ReportingPaginateReportCategoriesController {
  constructor(private readonly handler: ReportingPaginateReportCategoriesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate report-categories' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
