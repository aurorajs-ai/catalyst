/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import {
  SapIntegrationCreateSapPullRecordDto,
  SapIntegrationSapPullRecordDto,
} from '@api/sap-integration/sap-pull-record/index.js';
import { SapIntegrationCreateSapPullRecordsHandler } from '@app/sap-integration/sap-pull-record/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-pull-record')
@Controller('sap-integration/sap-pull-records/create')
@Auth('sapIntegration.sapPullRecord.create')
export class SapIntegrationCreateSapPullRecordsController {
  constructor(private readonly handler: SapIntegrationCreateSapPullRecordsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create sap-pull-records in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [SapIntegrationSapPullRecordDto],
  })
  @ApiBody({ type: [SapIntegrationCreateSapPullRecordDto] })
  async main(
    @Body() payload: SapIntegrationCreateSapPullRecordDto[],
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
