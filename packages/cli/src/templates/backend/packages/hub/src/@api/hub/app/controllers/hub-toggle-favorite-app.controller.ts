/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - @Auth('hub.launchpad.access') — FIX 3: replaces bare @Auth().
 *   - Payload type: HubToggleFavoriteAppInput from @api/graphql (canonical, no local duplicate).
 *   - @CurrentAccount() param decorator for account injection.
 */
import { HubToggleFavoriteAppInput, IamAccount } from '@api/graphql.js';
import { HubToggleFavoriteAppHandler } from '@app/hub/app/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app')
@Controller('hub/app/toggle-favorite')
// FIX 3: hub.launchpad.access gates all user-facing launchpad endpoints.
@Auth('hub.launchpad.access')
export class HubToggleFavoriteAppController {
  constructor(private readonly handler: HubToggleFavoriteAppHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Toggle favorite state for an app (current account only)' })
  @ApiOkResponse({ description: 'The operation has been successfully executed.' })
  async main(
    @Body() payload: HubToggleFavoriteAppInput,
    @CurrentAccount() currentAccount: IamAccount,
  ) {
    return await this.handler.main(payload, currentAccount);
  }
}
