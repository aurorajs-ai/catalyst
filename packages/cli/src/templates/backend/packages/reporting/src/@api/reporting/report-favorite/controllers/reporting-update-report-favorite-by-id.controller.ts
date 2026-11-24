/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-favorite.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    BR-REPORT-FAVORITE: accountId is resolved from the JWT principal in the
 *    handler, NEVER from the payload. Without this, handlerMeta.currentAccount
 *    is undefined and the handler's fail-closed guard rejects every request.
 */
import { IamAccount } from '@api/graphql.js';
import {
  ReportingReportFavoriteDto,
  ReportingUpdateReportFavoriteByIdDto,
} from '@api/reporting/report-favorite/index.js';
import { ReportingUpdateReportFavoriteByIdHandler } from '@app/reporting/report-favorite/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-favorite')
@Controller('reporting/report-favorite/update')
@Auth('reporting.reportFavorite.update')
export class ReportingUpdateReportFavoriteByIdController {
  constructor(private readonly handler: ReportingUpdateReportFavoriteByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update report-favorite by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ReportingReportFavoriteDto,
  })
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Body() payload: ReportingUpdateReportFavoriteByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      currentAccount,
      timezone,
    });
  }
}
