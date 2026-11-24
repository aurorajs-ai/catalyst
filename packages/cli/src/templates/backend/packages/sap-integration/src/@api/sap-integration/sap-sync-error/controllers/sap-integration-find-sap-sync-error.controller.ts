/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { SapIntegrationSapSyncErrorDto } from '@api/sap-integration/sap-sync-error/index.js';
import { SapIntegrationFindSapSyncErrorHandler } from '@app/sap-integration/sap-sync-error/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-error')
@Controller('sap-integration/sap-sync-error/find')
@Auth('sapIntegration.sapSyncError.get')
export class SapIntegrationFindSapSyncErrorController {
  constructor(private readonly handler: SapIntegrationFindSapSyncErrorHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find sap-sync-error according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: SapIntegrationSapSyncErrorDto,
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
