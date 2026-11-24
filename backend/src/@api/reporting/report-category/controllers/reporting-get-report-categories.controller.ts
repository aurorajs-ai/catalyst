/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingReportCategoryDto } from '@api/reporting/report-category/index.js';
import { ReportingGetReportCategoriesHandler } from '@app/reporting/report-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-category')
@Controller('reporting/report-categories/get')
@Auth('reporting.reportCategory.get')
export class ReportingGetReportCategoriesController {
  constructor(private readonly handler: ReportingGetReportCategoriesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get report-categories according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ReportingReportCategoryDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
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
