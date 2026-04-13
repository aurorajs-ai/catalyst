/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { OAuthAuthorizationCodeDto } from '@api/o-auth/authorization-code';
import { OAuthDeleteAuthorizationCodeByIdHandler } from '@app/o-auth/authorization-code';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] authorization-code')
@Controller('o-auth/authorization-code/delete')
@Auth('oAuth.authorizationCode.delete')
export class OAuthDeleteAuthorizationCodeByIdController {
  constructor(private readonly handler: OAuthDeleteAuthorizationCodeByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete authorization-code by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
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
