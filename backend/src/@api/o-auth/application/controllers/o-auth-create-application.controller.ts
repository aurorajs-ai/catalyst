/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
 */
import { OAuthApplicationDto, OAuthCreateApplicationDto } from '@api/o-auth/application/index.js';
import { OAuthCreateApplicationHandler } from '@app/o-auth/application/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] application')
@Controller('o-auth/application/create')
@Auth('oAuth.application.create')
export class OAuthCreateApplicationController {
  constructor(private readonly handler: OAuthCreateApplicationHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create application' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: OAuthApplicationDto,
  })
  async main(
    @Body() payload: OAuthCreateApplicationDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
