/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/client.aurora.yaml
 */
import { OAuthClientDto, OAuthCreateClientDto } from '@api/o-auth/client/index.js';
import { OAuthCreateClientHandler } from '@app/o-auth/client/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] client')
@Controller('o-auth/client/create')
@Auth('oAuth.client.create')
export class OAuthCreateClientController {
  constructor(private readonly handler: OAuthCreateClientHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create client' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: OAuthClientDto,
  })
  async main(
    @Body() payload: OAuthCreateClientDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
