/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingReportCategoryDto } from '@api/reporting/report-category';
import { ReportingGetRawReportCategoriesHandler } from '@app/reporting/report-category';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-category')
@Controller('reporting/report-categories/get-raw')
@Auth('reporting.reportCategory.get')
export class ReportingGetRawReportCategoriesController {
  constructor(private readonly handler: ReportingGetRawReportCategoriesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get report-categories according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ReportingReportCategoryDto],
  })
  @ApiBody({ type: String })
  @ApiQuery({ name: 'query', type: String })
  async main(@Body('sql') sql?: string, @Timezone() timezone?: string) {
    return await this.handler.main(sql, {
      timezone,
    });
  }
}
