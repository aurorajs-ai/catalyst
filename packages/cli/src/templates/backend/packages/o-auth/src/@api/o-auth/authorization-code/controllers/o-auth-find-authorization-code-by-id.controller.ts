/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { OAuthAuthorizationCodeDto } from '@api/o-auth/authorization-code/index.js';
import { OAuthFindAuthorizationCodeByIdHandler } from '@app/o-auth/authorization-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] authorization-code')
@Controller('o-auth/authorization-code/find')
@Auth('oAuth.authorizationCode.get')
export class OAuthFindAuthorizationCodeByIdController {
  constructor(private readonly handler: OAuthFindAuthorizationCodeByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find authorization-code by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: OAuthAuthorizationCodeDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
