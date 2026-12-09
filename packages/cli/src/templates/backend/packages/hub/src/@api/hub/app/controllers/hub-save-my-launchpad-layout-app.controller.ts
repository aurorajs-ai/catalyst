/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - @Auth('hub.launchpad.access') — guards all user-facing launchpad endpoints.
 *   - Input type: HubSaveMyLaunchpadLayoutInput (not HubUpdateAppByIdDto).
 *   - @CurrentAccount() param decorator for IDOR-safe account injection.
 *   - No constraint body — the save is always scoped to the current account.
 */
import { HubSaveMyLaunchpadLayoutInput, IamAccount } from '@api/graphql.js';
import { HubSaveMyLaunchpadLayoutAppHandler } from '@app/hub/app/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app')
@Controller('hub/app/save-my-launchpad-layout')
@Auth('hub.launchpad.access')
export class HubSaveMyLaunchpadLayoutAppController {
  constructor(private readonly handler: HubSaveMyLaunchpadLayoutAppHandler) {}

  @Post()
  @ApiOperation({ summary: "Full-replace the authenticated account's launchpad layout" })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: HubSaveMyLaunchpadLayoutInput,
    @CurrentAccount() currentAccount: IamAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, currentAccount, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
