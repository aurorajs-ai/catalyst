/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import {
  OAuthAuthorizationCodeDto,
  OAuthUpdateAuthorizationCodeByIdDto,
} from '@api/o-auth/authorization-code';
import { OAuthUpdateAuthorizationCodeByIdHandler } from '@app/o-auth/authorization-code';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] authorization-code')
@Controller('o-auth/authorization-code/update')
@Auth('oAuth.authorizationCode.update')
export class OAuthUpdateAuthorizationCodeByIdController {
  constructor(private readonly handler: OAuthUpdateAuthorizationCodeByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update authorization-code by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: OAuthAuthorizationCodeDto,
  })
  async main(
    @Body() payload: OAuthUpdateAuthorizationCodeByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
