/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
import { OAuthAccessTokenDto } from '@api/o-auth/access-token';
import { OAuthDeleteAccessTokensHandler } from '@app/o-auth/access-token';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] access-token')
@Controller('o-auth/access-tokens/delete')
@Auth('oAuth.accessToken.delete')
export class OAuthDeleteAccessTokensController {
  constructor(private readonly handler: OAuthDeleteAccessTokensHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete access-tokens in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [OAuthAccessTokenDto],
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
