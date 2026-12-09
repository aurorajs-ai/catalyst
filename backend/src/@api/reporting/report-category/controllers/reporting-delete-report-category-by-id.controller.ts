/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingReportCategoryDto } from '@api/reporting/report-category/index.js';
import { ReportingDeleteReportCategoryByIdHandler } from '@app/reporting/report-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-category')
@Controller('reporting/report-category/delete')
@Auth('reporting.reportCategory.delete')
export class ReportingDeleteReportCategoryByIdController {
  constructor(private readonly handler: ReportingDeleteReportCategoryByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete report-category by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ReportingReportCategoryDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
