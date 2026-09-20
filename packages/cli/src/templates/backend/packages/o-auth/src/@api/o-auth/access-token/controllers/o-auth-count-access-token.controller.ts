/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
import { OAuthCountAccessTokenHandler } from '@app/o-auth/access-token/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] access-token')
@Controller('o-auth/access-token/count')
@Auth('oAuth.accessToken.get')
export class OAuthCountAccessTokenController {
  constructor(private readonly handler: OAuthCountAccessTokenHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Count access-tokens according to query' })
  @ApiOkResponse({ description: 'The records has been counted successfully.', type: Number })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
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
