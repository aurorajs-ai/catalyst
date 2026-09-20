/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { OAuthApplicationClientDto } from '@api/o-auth/application-client/index.js';
import { OAuthFindApplicationClientHandler } from '@app/o-auth/application-client/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] application-client')
@Controller('o-auth/application-client/find')
@Auth('oAuth.applicationClient.get')
export class OAuthFindApplicationClientController {
  constructor(private readonly handler: OAuthFindApplicationClientHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find application-client according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: OAuthApplicationClientDto,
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
