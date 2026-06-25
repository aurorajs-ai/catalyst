/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - @Auth('hub.launchpad.access') — FIX 3: replaces bare @Auth().
 *   - Payload type: HubReorderAppsInput from @api/graphql (canonical, no local duplicate).
 *   - @CurrentAccount() param decorator for account injection.
 */
import { HubReorderAppsInput, IamAccount } from '@api/graphql';
import { HubReorderAppsAppHandler } from '@app/hub/app';
import { Auth } from '@aurora/decorators';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app')
@Controller('hub/app/reorder-apps')
// FIX 3: hub.launchpad.access gates all user-facing launchpad endpoints.
@Auth('hub.launchpad.access')
export class HubReorderAppsAppController {
  constructor(private readonly handler: HubReorderAppsAppHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Persist personal sort order for a group (current account only)' })
  @ApiOkResponse({ description: 'The operation has been successfully executed.' })
  async main(@Body() payload: HubReorderAppsInput, @CurrentAccount() currentAccount: IamAccount) {
    return await this.handler.main(payload, currentAccount);
  }
}
