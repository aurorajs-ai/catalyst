/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { SapIntegrationSapSyncErrorDto } from '@api/sap-integration/sap-sync-error/index.js';
import { SapIntegrationDeleteSapSyncErrorByIdHandler } from '@app/sap-integration/sap-sync-error/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-error')
@Controller('sap-integration/sap-sync-error/delete')
@Auth('sapIntegration.sapSyncError.delete')
export class SapIntegrationDeleteSapSyncErrorByIdController {
  constructor(private readonly handler: SapIntegrationDeleteSapSyncErrorByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete sap-sync-error by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: SapIntegrationSapSyncErrorDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
