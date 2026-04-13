/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import { OAuthRefreshTokenDto } from '@api/o-auth/refresh-token';
import { OAuthDeleteRefreshTokensHandler } from '@app/o-auth/refresh-token';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] refresh-token')
@Controller('o-auth/refresh-tokens/delete')
@Auth('oAuth.refreshToken.delete')
export class OAuthDeleteRefreshTokensController {
  constructor(private readonly handler: OAuthDeleteRefreshTokensHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete refresh-tokens in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [OAuthRefreshTokenDto],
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
