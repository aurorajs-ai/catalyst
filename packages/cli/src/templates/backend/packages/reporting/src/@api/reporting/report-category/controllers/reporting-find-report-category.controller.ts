/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingReportCategoryDto } from '@api/reporting/report-category/index.js';
import { ReportingFindReportCategoryHandler } from '@app/reporting/report-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-category')
@Controller('reporting/report-category/find')
@Auth('reporting.reportCategory.get')
export class ReportingFindReportCategoryController {
  constructor(private readonly handler: ReportingFindReportCategoryHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find report-category according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ReportingReportCategoryDto,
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
