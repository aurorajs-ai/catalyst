/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { OAuthAuthorizationCodeDto } from '@api/o-auth/authorization-code';
import { OAuthGetAuthorizationCodesHandler } from '@app/o-auth/authorization-code';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] authorization-code')
@Controller('o-auth/authorization-codes/get')
@Auth('oAuth.authorizationCode.get')
export class OAuthGetAuthorizationCodesController {
  constructor(private readonly handler: OAuthGetAuthorizationCodesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get authorization-codes according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [OAuthAuthorizationCodeDto],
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
