/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 *
 * MANUALLY MAINTAINED — handler body implementing the my-preferences business logic.
 * Re-apply after regen: currentAccount injection, account-scoped query.
 */
import { HubAppPreference, IamAccount } from '@api/graphql.js';
import { HubGetAppsAccountsService } from '@app/hub/app-account/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubMyPreferencesAppHandler {
  constructor(private readonly getService: HubGetAppsAccountsService) {}

  async main(currentAccount: IamAccount, handlerMeta?: HandlerMeta): Promise<HubAppPreference[]> {
    const accountId = currentAccount.id;

    // Retrieve only the rows that belong to this account.
    // Aurora Query DSL leaf form is REQUIRED — a bare `{ accountId }` shorthand
    // (Sequelize-style) is rejected by QueryDslValidator's default-deny
    // whitelist (F3 Drizzle cutover).
    const rows = await this.getService.main(
      { where: { accountId: { eq: accountId } } },
      undefined,
      handlerMeta,
    );

    // Map to the agreed return shape: appId + isFavorite + x + y (sort removed — (x, y) is the sole position state)
    return (rows ?? []).map((row: any) => ({
      appId: row.appId,
      isFavorite: row.isFavorite,
      x: row.x ?? null,
      y: row.y ?? null,
    }));
  }
}
