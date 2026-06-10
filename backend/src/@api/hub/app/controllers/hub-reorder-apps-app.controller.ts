/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - @Auth('hub.dashboard.access') — FIX 3: replaces bare @Auth().
 *   - Payload type: inline DTO with appIds array.
 *   - @CurrentAccount() param decorator for account injection.
 */
import { IamAccount } from '@api/graphql';
import { HubReorderAppsAppHandler } from '@app/hub/app';
import { Auth } from '@aurora/decorators';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

class HubReorderAppsDto {
  appIds: string[];
}

@ApiTags('[hub] app')
@Controller('hub/app/reorder-apps')
// FIX 3: hub.dashboard.access gates all user-facing dashboard endpoints.
@Auth('hub.dashboard.access')
export class HubReorderAppsAppController {
  constructor(private readonly handler: HubReorderAppsAppHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Persist personal sort order for a group (current account only)' })
  @ApiOkResponse({ description: 'The operation has been successfully executed.' })
  async main(
    @Body() payload: HubReorderAppsDto,
    @CurrentAccount() currentAccount: IamAccount,
  ) {
    return await this.handler.main(payload, currentAccount);
  }
}
