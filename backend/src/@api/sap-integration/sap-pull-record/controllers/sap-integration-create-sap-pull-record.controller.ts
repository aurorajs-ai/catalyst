/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import {
  SapIntegrationCreateSapPullRecordDto,
  SapIntegrationSapPullRecordDto,
} from '@api/sap-integration/sap-pull-record/index.js';
import { SapIntegrationCreateSapPullRecordHandler } from '@app/sap-integration/sap-pull-record/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-pull-record')
@Controller('sap-integration/sap-pull-record/create')
@Auth('sapIntegration.sapPullRecord.create')
export class SapIntegrationCreateSapPullRecordController {
  constructor(private readonly handler: SapIntegrationCreateSapPullRecordHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create sap-pull-record' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: SapIntegrationSapPullRecordDto,
  })
  async main(@Body() payload: SapIntegrationCreateSapPullRecordDto, @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
