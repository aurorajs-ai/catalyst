/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { OAuthApplicationClientDto } from '@api/o-auth/application-client';
import { OAuthFindApplicationClientByIdHandler } from '@app/o-auth/application-client';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] application-client')
@Controller('o-auth/application-client/find')
@Auth('oAuth.applicationClient.get')
export class OAuthFindApplicationClientByIdController {
  constructor(private readonly handler: OAuthFindApplicationClientByIdHandler) {}

  @Post(':applicationId/:clientId')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find application-client by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: OAuthApplicationClientDto,
  })
  async main(
    @Param('applicationId') applicationId: string,
    @Param('clientId') clientId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(applicationId, clientId, constraint, {
      timezone,
    });
  }
}
