/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationPaginateSapEventLogsHandler } from '@app/sap-integration/sap-event-log/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Pagination, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-event-log')
@Controller('sap-integration/sap-event-logs/paginate')
@Auth('sapIntegration.sapEventLog.get')
export class SapIntegrationPaginateSapEventLogsController {
  constructor(private readonly handler: SapIntegrationPaginateSapEventLogsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate sap-event-logs' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
