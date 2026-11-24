/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccountDto, HubCreateAppAccountDto } from '@api/hub/app-account/index.js';
import { HubCreateAppAccountHandler } from '@app/hub/app-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app-account')
@Controller('hub/app-account/create')
@Auth('hub.appAccount.create')
export class HubCreateAppAccountController {
  constructor(private readonly handler: HubCreateAppAccountHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create app-account' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: HubAppAccountDto,
  })
  async main(@Body() payload: HubCreateAppAccountDto, @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
