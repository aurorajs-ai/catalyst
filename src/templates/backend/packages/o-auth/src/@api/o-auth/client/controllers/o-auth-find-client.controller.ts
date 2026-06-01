/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/client.aurora.yaml
 */
import { OAuthClientDto } from '@api/o-auth/client';
import { OAuthFindClientHandler } from '@app/o-auth/client';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] client')
@Controller('o-auth/client/find')
@Auth('oAuth.client.get')
export class OAuthFindClientController {
  constructor(private readonly handler: OAuthFindClientHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find client according to query' })
  @ApiOkResponse({ description: 'The record has been successfully created.', type: OAuthClientDto })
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
