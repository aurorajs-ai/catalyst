/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import {
  ReportingCreateReportFavoriteDto,
  ReportingReportFavoriteDto,
} from '@api/reporting/report-favorite';
import { ReportingCreateReportFavoriteHandler } from '@app/reporting/report-favorite';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-favorite')
@Controller('reporting/report-favorite/create')
@Auth('reporting.reportFavorite.create')
export class ReportingCreateReportFavoriteController {
  constructor(private readonly handler: ReportingCreateReportFavoriteHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create report-favorite' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ReportingReportFavoriteDto,
  })
  async main(@Body() payload: ReportingCreateReportFavoriteDto, @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
