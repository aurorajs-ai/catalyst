/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { OAuthAuthorizationCodeDto } from '@api/o-auth/authorization-code/index.js';
import { OAuthFindAuthorizationCodeHandler } from '@app/o-auth/authorization-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] authorization-code')
@Controller('o-auth/authorization-code/find')
@Auth('oAuth.authorizationCode.get')
export class OAuthFindAuthorizationCodeController {
  constructor(private readonly handler: OAuthFindAuthorizationCodeHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find authorization-code according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: OAuthAuthorizationCodeDto,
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
