/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { SapIntegrationSapPullRecordDto } from '@api/sap-integration/sap-pull-record/index.js';
import { SapIntegrationDeleteSapPullRecordsHandler } from '@app/sap-integration/sap-pull-record/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-pull-record')
@Controller('sap-integration/sap-pull-records/delete')
@Auth('sapIntegration.sapPullRecord.delete')
export class SapIntegrationDeleteSapPullRecordsController {
  constructor(private readonly handler: SapIntegrationDeleteSapPullRecordsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete sap-pull-records in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [SapIntegrationSapPullRecordDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
