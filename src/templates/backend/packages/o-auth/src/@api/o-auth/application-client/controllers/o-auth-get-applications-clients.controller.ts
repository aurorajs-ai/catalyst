/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { OAuthApplicationClientDto } from '@api/o-auth/application-client';
import { OAuthGetApplicationsClientsHandler } from '@app/o-auth/application-client';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] application-client')
@Controller('o-auth/applications-clients/get')
@Auth('oAuth.applicationClient.get')
export class OAuthGetApplicationsClientsController {
  constructor(private readonly handler: OAuthGetApplicationsClientsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get applications-clients according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [OAuthApplicationClientDto],
  })
  @ApiBody({ type: QueryStatement })
  @ApiQuery({ name: 'query', type: QueryStatement })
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
