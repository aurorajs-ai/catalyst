/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { SapIntegrationSapSyncErrorDto } from '@api/sap-integration/sap-sync-error/index.js';
import { SapIntegrationGetSapSyncErrorsHandler } from '@app/sap-integration/sap-sync-error/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-error')
@Controller('sap-integration/sap-sync-errors/get')
@Auth('sapIntegration.sapSyncError.get')
export class SapIntegrationGetSapSyncErrorsController {
  constructor(private readonly handler: SapIntegrationGetSapSyncErrorsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get sap-sync-errors according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [SapIntegrationSapSyncErrorDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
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
