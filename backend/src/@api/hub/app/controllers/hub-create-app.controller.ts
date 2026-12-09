/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import { HubAppDto, HubCreateAppDto } from '@api/hub/app/index.js';
import { HubCreateAppHandler } from '@app/hub/app/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app')
@Controller('hub/app/create')
@Auth('hub.app.create')
export class HubCreateAppController {
  constructor(private readonly handler: HubCreateAppHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create app' })
  @ApiCreatedResponse({ description: 'The record has been successfully created.', type: HubAppDto })
  async main(
    @Body() payload: HubCreateAppDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
