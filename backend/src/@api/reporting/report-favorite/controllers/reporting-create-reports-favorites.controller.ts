/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import {
  ReportingCreateReportFavoriteDto,
  ReportingReportFavoriteDto,
} from '@api/reporting/report-favorite';
import { ReportingCreateReportsFavoritesHandler } from '@app/reporting/report-favorite';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-favorite')
@Controller('reporting/reports-favorites/create')
@Auth('reporting.reportFavorite.create')
export class ReportingCreateReportsFavoritesController {
  constructor(private readonly handler: ReportingCreateReportsFavoritesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create reports-favorites in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [ReportingReportFavoriteDto],
  })
  @ApiBody({ type: [ReportingCreateReportFavoriteDto] })
  async main(@Body() payload: ReportingCreateReportFavoriteDto[], @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
