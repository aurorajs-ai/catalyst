/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccountDto, HubCreateAppAccountDto } from '@api/hub/app-account/index.js';
import { HubCreateAppsAccountsHandler } from '@app/hub/app-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app-account')
@Controller('hub/apps-accounts/create')
@Auth('hub.appAccount.create')
export class HubCreateAppsAccountsController {
  constructor(private readonly handler: HubCreateAppsAccountsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create apps-accounts in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [HubAppAccountDto],
  })
  @ApiBody({ type: [HubCreateAppAccountDto] })
  async main(@Body() payload: HubCreateAppAccountDto[], @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
