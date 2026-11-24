/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { SapIntegrationSapSyncErrorDto } from '@api/sap-integration/sap-sync-error/index.js';
import { SapIntegrationFindSapSyncErrorByIdHandler } from '@app/sap-integration/sap-sync-error/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-error')
@Controller('sap-integration/sap-sync-error/find')
@Auth('sapIntegration.sapSyncError.get')
export class SapIntegrationFindSapSyncErrorByIdController {
  constructor(private readonly handler: SapIntegrationFindSapSyncErrorByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find sap-sync-error by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: SapIntegrationSapSyncErrorDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
