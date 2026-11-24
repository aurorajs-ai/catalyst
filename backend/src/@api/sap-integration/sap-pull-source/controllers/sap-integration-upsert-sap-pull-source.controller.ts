/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import {
  SapIntegrationSapPullSourceDto,
  SapIntegrationUpdateSapPullSourceByIdDto,
} from '@api/sap-integration/sap-pull-source/index.js';
import { SapIntegrationUpsertSapPullSourceHandler } from '@app/sap-integration/sap-pull-source/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-pull-source')
@Controller('sap-integration/sap-pull-source/upsert')
@Auth('sapIntegration.sapPullSource.upsert')
export class SapIntegrationUpsertSapPullSourceController {
  constructor(private readonly handler: SapIntegrationUpsertSapPullSourceHandler) {}

  @Post()
  @ApiOperation({ summary: 'Upsert sap-pull-source' })
  @ApiCreatedResponse({
    description: 'The record has been successfully upserted.',
    type: SapIntegrationSapPullSourceDto,
  })
  async main(
    @Body() payload: SapIntegrationUpdateSapPullSourceByIdDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
