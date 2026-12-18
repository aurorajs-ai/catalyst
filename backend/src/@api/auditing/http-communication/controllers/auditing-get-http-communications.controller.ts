/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import { AuditingHttpCommunicationDto } from '@api/auditing/http-communication/index.js';
import { AuditingGetHttpCommunicationsHandler } from '@app/auditing/http-communication/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[auditing] http-communication')
@Controller('auditing/http-communications/get')
@Auth('auditing.httpCommunication.get')
export class AuditingGetHttpCommunicationsController {
  constructor(private readonly handler: AuditingGetHttpCommunicationsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get http-communications according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [AuditingHttpCommunicationDto],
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
