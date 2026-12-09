/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import {
  SapIntegrationSapPullRecordDto,
  SapIntegrationUpdateSapPullRecordByIdDto,
} from '@api/sap-integration/sap-pull-record/index.js';
import { SapIntegrationUpdateSapPullRecordByIdHandler } from '@app/sap-integration/sap-pull-record/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-pull-record')
@Controller('sap-integration/sap-pull-record/update')
@Auth('sapIntegration.sapPullRecord.update')
export class SapIntegrationUpdateSapPullRecordByIdController {
  constructor(private readonly handler: SapIntegrationUpdateSapPullRecordByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update sap-pull-record by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: SapIntegrationSapPullRecordDto,
  })
  async main(
    @Body() payload: SapIntegrationUpdateSapPullRecordByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
