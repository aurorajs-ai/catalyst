/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import {
  ReportingReportCategoryDto,
  ReportingUpdateReportCategoryByIdDto,
} from '@api/reporting/report-category/index.js';
import { ReportingUpdateReportCategoryByIdHandler } from '@app/reporting/report-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-category')
@Controller('reporting/report-category/update')
@Auth('reporting.reportCategory.update')
export class ReportingUpdateReportCategoryByIdController {
  constructor(private readonly handler: ReportingUpdateReportCategoryByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update report-category by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ReportingReportCategoryDto,
  })
  async main(
    @Body() payload: ReportingUpdateReportCategoryByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
