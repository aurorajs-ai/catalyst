/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-favorite.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    BR-REPORT-FAVORITE: accountId is resolved from the JWT principal in the
 *    handler for EVERY item in the batch, NEVER from the payload. Without this,
 *    handlerMeta.currentAccount is undefined and the handler's fail-closed
 *    guard rejects every request.
 */
import { IamAccount } from '@api/graphql.js';
import {
  ReportingCreateReportFavoriteDto,
  ReportingReportFavoriteDto,
} from '@api/reporting/report-favorite/index.js';
import { ReportingCreateReportsFavoritesHandler } from '@app/reporting/report-favorite/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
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
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Body() payload: ReportingCreateReportFavoriteDto[],
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, {
      currentAccount,
      timezone,
    });
  }
}
