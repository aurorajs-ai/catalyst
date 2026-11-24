/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingReportDto } from '@api/reporting/report/index.js';
import { ReportingDeleteReportByIdHandler } from '@app/reporting/report/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report')
@Controller('reporting/report/delete')
@Auth('reporting.report.delete')
export class ReportingDeleteReportByIdController {
  constructor(private readonly handler: ReportingDeleteReportByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete report by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ReportingReportDto,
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
