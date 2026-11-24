/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import {
  SapIntegrationSapSyncErrorDto,
  SapIntegrationUpdateSapSyncErrorsDto,
} from '@api/sap-integration/sap-sync-error/index.js';
import { SapIntegrationUpdateSapSyncErrorsHandler } from '@app/sap-integration/sap-sync-error/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-error')
@Controller('sap-integration/sap-sync-errors/update')
@Auth('sapIntegration.sapSyncError.update')
export class SapIntegrationUpdateSapSyncErrorsController {
  constructor(private readonly handler: SapIntegrationUpdateSapSyncErrorsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update sap-sync-errors' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: SapIntegrationSapSyncErrorDto,
  })
  async main(
    @Body('payload') payload: SapIntegrationUpdateSapSyncErrorsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
