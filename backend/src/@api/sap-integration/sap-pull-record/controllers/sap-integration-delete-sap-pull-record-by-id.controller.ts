/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { SapIntegrationSapPullRecordDto } from '@api/sap-integration/sap-pull-record/index.js';
import { SapIntegrationDeleteSapPullRecordByIdHandler } from '@app/sap-integration/sap-pull-record/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-pull-record')
@Controller('sap-integration/sap-pull-record/delete')
@Auth('sapIntegration.sapPullRecord.delete')
export class SapIntegrationDeleteSapPullRecordByIdController {
  constructor(private readonly handler: SapIntegrationDeleteSapPullRecordByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete sap-pull-record by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: SapIntegrationSapPullRecordDto,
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
