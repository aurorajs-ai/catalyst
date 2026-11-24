/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import {
  SapIntegrationCreateSapPullSourceDto,
  SapIntegrationSapPullSourceDto,
} from '@api/sap-integration/sap-pull-source/index.js';
import { SapIntegrationCreateSapPullSourceHandler } from '@app/sap-integration/sap-pull-source/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-pull-source')
@Controller('sap-integration/sap-pull-source/create')
@Auth('sapIntegration.sapPullSource.create')
export class SapIntegrationCreateSapPullSourceController {
  constructor(private readonly handler: SapIntegrationCreateSapPullSourceHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create sap-pull-source' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: SapIntegrationSapPullSourceDto,
  })
  async main(
    @Body() payload: SapIntegrationCreateSapPullSourceDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
