/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import {
  OAuthApplicationClientDto,
  OAuthUpdateApplicationClientByIdDto,
} from '@api/o-auth/application-client';
import { OAuthUpdateApplicationClientByIdHandler } from '@app/o-auth/application-client';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] application-client')
@Controller('o-auth/application-client/update')
@Auth('oAuth.applicationClient.update')
export class OAuthUpdateApplicationClientByIdController {
  constructor(private readonly handler: OAuthUpdateApplicationClientByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update application-client by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: OAuthApplicationClientDto,
  })
  async main(
    @Body() payload: OAuthUpdateApplicationClientByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
