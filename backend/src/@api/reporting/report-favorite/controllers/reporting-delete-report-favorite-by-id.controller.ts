/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-favorite.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    BR-REPORT-FAVORITE: accountId is resolved from the JWT principal in the
 *    handler, NEVER from a client-supplied route param. Without this,
 *    handlerMeta.currentAccount is undefined and the handler's fail-closed
 *    guard rejects every request.
 *  - Route no longer takes an :accountId segment (IDOR fix).
 */
import { IamAccount } from '@api/graphql.js';
import { ReportingReportFavoriteDto } from '@api/reporting/report-favorite/index.js';
import { ReportingDeleteReportFavoriteByIdHandler } from '@app/reporting/report-favorite/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-favorite')
@Controller('reporting/report-favorite/delete')
@Auth('reporting.reportFavorite.delete')
export class ReportingDeleteReportFavoriteByIdController {
  constructor(private readonly handler: ReportingDeleteReportFavoriteByIdHandler) {}

  @Delete(':reportId')
  @ApiOperation({ summary: 'Delete report-favorite by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ReportingReportFavoriteDto,
  })
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Param('reportId') reportId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(reportId, constraint, {
      currentAccount,
      timezone,
    });
  }
}
