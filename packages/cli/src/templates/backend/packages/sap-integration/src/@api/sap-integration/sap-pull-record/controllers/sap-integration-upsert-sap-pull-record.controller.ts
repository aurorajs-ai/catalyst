/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import {
  SapIntegrationSapPullRecordDto,
  SapIntegrationUpdateSapPullRecordByIdDto,
} from '@api/sap-integration/sap-pull-record/index.js';
import { SapIntegrationUpsertSapPullRecordHandler } from '@app/sap-integration/sap-pull-record/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-pull-record')
@Controller('sap-integration/sap-pull-record/upsert')
@Auth('sapIntegration.sapPullRecord.upsert')
export class SapIntegrationUpsertSapPullRecordController {
  constructor(private readonly handler: SapIntegrationUpsertSapPullRecordHandler) {}

  @Post()
  @ApiOperation({ summary: 'Upsert sap-pull-record' })
  @ApiCreatedResponse({
    description: 'The record has been successfully upserted.',
    type: SapIntegrationSapPullRecordDto,
  })
  async main(
    @Body() payload: SapIntegrationUpdateSapPullRecordByIdDto,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
