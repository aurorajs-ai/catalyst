/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationSapEventLogDto } from '@api/sap-integration/sap-event-log/index.js';
import { SapIntegrationDeleteSapEventLogByIdHandler } from '@app/sap-integration/sap-event-log/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-event-log')
@Controller('sap-integration/sap-event-log/delete')
@Auth('sapIntegration.sapEventLog.delete')
export class SapIntegrationDeleteSapEventLogByIdController {
  constructor(private readonly handler: SapIntegrationDeleteSapEventLogByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete sap-event-log by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: SapIntegrationSapEventLogDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
