/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - @Auth('hub.dashboard.access') — FIX 3: replaces bare @Auth().
 *   - No body payload — result is always scoped to currentAccount.
 *   - @CurrentAccount() param decorator for account injection.
 */
import { IamAccount } from '@api/graphql';
import { HubMyPreferencesAppHandler } from '@app/hub/app';
import { Auth } from '@aurora/decorators';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app')
@Controller('hub/app/my-preferences')
// FIX 3: hub.dashboard.access gates all user-facing dashboard endpoints.
@Auth('hub.dashboard.access')
export class HubMyPreferencesAppController {
  constructor(private readonly handler: HubMyPreferencesAppHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Return personal preferences for the current account' })
  @ApiOkResponse({ description: 'The operation has been successfully executed.' })
  async main(
    @CurrentAccount() currentAccount: IamAccount,
  ) {
    return await this.handler.main(currentAccount);
  }
}
