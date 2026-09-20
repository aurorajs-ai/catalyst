/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/client.aurora.yaml
 */
import { OAuthClientDto } from '@api/o-auth/client/index.js';
import { OAuthGetClientsHandler } from '@app/o-auth/client/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] client')
@Controller('o-auth/clients/get')
@Auth('oAuth.client.get')
export class OAuthGetClientsController {
  constructor(private readonly handler: OAuthGetClientsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get clients according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [OAuthClientDto],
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
