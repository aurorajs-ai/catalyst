/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-favorite.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    BR-REPORT-FAVORITE: accountId is resolved from the JWT principal in the
 *    handler, NEVER from the client `query`. Without this,
 *    handlerMeta.currentAccount is undefined and the handler's fail-closed
 *    guard rejects every request.
 */
import { IamAccount } from '@api/graphql.js';
import { ReportingReportFavoriteDto } from '@api/reporting/report-favorite/index.js';
import { ReportingDeleteReportsFavoritesHandler } from '@app/reporting/report-favorite/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report-favorite')
@Controller('reporting/reports-favorites/delete')
@Auth('reporting.reportFavorite.delete')
export class ReportingDeleteReportsFavoritesController {
  constructor(private readonly handler: ReportingDeleteReportsFavoritesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete reports-favorites in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [ReportingReportFavoriteDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      currentAccount,
      timezone,
    });
  }
}
