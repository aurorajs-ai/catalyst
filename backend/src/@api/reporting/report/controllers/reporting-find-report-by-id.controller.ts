/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingReportDto } from '@api/reporting/report/index.js';
import { ReportingFindReportByIdHandler } from '@app/reporting/report/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report')
@Controller('reporting/report/find')
@Auth('reporting.report.get')
export class ReportingFindReportByIdController {
  constructor(private readonly handler: ReportingFindReportByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find report by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ReportingReportDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
