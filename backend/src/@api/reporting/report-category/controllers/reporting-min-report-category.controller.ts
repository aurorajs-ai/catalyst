/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingMinReportCategoryHandler } from '@app/reporting/report-category';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-category')
@Controller('reporting/report-category/min')
@Auth('reporting.reportCategory.get')
export class ReportingMinReportCategoryController {
  constructor(private readonly handler: ReportingMinReportCategoryHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Min a column of report-categories according to query' })
  @ApiOkResponse({ description: 'The column minimum has been found successfully.', type: Number })
  @ApiQuery({ name: 'field', type: String })
  @ApiQuery({ name: 'queryStatement', type: QueryStatement })
  @ApiQuery({ name: 'constraint', type: QueryStatement })
  async main(
    @Body('field') field: string,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(field, queryStatement, constraint, {
      timezone,
    });
  }
}
