/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
 */
import { OAuthApplicationDto, OAuthCreateApplicationDto } from '@api/o-auth/application';
import { OAuthCreateApplicationsHandler } from '@app/o-auth/application';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] application')
@Controller('o-auth/applications/create')
@Auth('oAuth.application.create')
export class OAuthCreateApplicationsController {
  constructor(private readonly handler: OAuthCreateApplicationsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create applications in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [OAuthApplicationDto],
  })
  @ApiBody({ type: [OAuthCreateApplicationDto] })
  async main(
    @Body() payload: OAuthCreateApplicationDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
