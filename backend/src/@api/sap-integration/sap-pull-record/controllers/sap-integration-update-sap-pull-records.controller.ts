/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import {
  SapIntegrationSapPullRecordDto,
  SapIntegrationUpdateSapPullRecordsDto,
} from '@api/sap-integration/sap-pull-record/index.js';
import { SapIntegrationUpdateSapPullRecordsHandler } from '@app/sap-integration/sap-pull-record/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-pull-record')
@Controller('sap-integration/sap-pull-records/update')
@Auth('sapIntegration.sapPullRecord.update')
export class SapIntegrationUpdateSapPullRecordsController {
  constructor(private readonly handler: SapIntegrationUpdateSapPullRecordsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update sap-pull-records' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: SapIntegrationSapPullRecordDto,
  })
  async main(
    @Body('payload') payload: SapIntegrationUpdateSapPullRecordsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
    });
  }
}
