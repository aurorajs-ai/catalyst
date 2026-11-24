/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationSapEventLogDto } from '@api/sap-integration/sap-event-log/index.js';
import { SapIntegrationFindSapEventLogByIdHandler } from '@app/sap-integration/sap-event-log/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-event-log')
@Controller('sap-integration/sap-event-log/find')
@Auth('sapIntegration.sapEventLog.get')
export class SapIntegrationFindSapEventLogByIdController {
  constructor(private readonly handler: SapIntegrationFindSapEventLogByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find sap-event-log by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: SapIntegrationSapEventLogDto,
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
