/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import { OAuthRefreshTokenDto } from '@api/o-auth/refresh-token/index.js';
import { OAuthGetRefreshTokensHandler } from '@app/o-auth/refresh-token/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] refresh-token')
@Controller('o-auth/refresh-tokens/get')
@Auth('oAuth.refreshToken.get')
export class OAuthGetRefreshTokensController {
  constructor(private readonly handler: OAuthGetRefreshTokensHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get refresh-tokens according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [OAuthRefreshTokenDto],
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
