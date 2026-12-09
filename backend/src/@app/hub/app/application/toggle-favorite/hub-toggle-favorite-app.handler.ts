/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 *
 * MANUALLY MAINTAINED — handler body implementing the toggle-favorite business logic.
 * Re-apply after regen: payload type, currentAccount injection, lazy upsert logic.
 * sort field removed — (x, y) is the sole position state; toggle only flips isFavorite.
 */
import { HubToggleFavoriteAppInput, HubToggleFavoriteResult, IamAccount } from '@api/graphql.js';
import {
  HubCreateAppAccountService,
  HubFindAppAccountByIdService,
  HubUpdateAppAccountByIdService,
} from '@app/hub/app-account/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubToggleFavoriteAppHandler {
  constructor(
    private readonly findByIdService: HubFindAppAccountByIdService,
    private readonly createService: HubCreateAppAccountService,
    private readonly updateByIdService: HubUpdateAppAccountByIdService,
  ) {}

  async main(
    payload: HubToggleFavoriteAppInput,
    currentAccount: IamAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<HubToggleFavoriteResult> {
    const { appId } = payload;
    const accountId = currentAccount.id;

    // Check if a preference row already exists for (appId, accountId)
    const existing = await this.findByIdService.main(appId, accountId, undefined, handlerMeta);

    if (!existing) {
      // Lazy upsert — no row yet: create with isFavorite: true.
      // x/y are left null (unplaced): the frontend places the tile on drop,
      // then persists the final position via saveMyLaunchpadLayout.
      await this.createService.main({ appId, accountId, isFavorite: true }, handlerMeta);
    } else {
      // Row exists — flip isFavorite only. x/y are NOT reset: they are written
      // by the saveMyLaunchpadLayout call that follows the pointer-drop or
      // keyboard commit. sort no longer exists on the pivot.
      const currentFavorite: boolean = existing.isFavorite;
      await this.updateByIdService.main(
        { appId, accountId, isFavorite: !currentFavorite },
        undefined,
        handlerMeta,
      );
    }

    // Re-read the row to return the confirmed new state
    const updated = await this.findByIdService.main(appId, accountId, undefined, handlerMeta);
    const isFavorite: boolean = updated ? updated.isFavorite : true;

    return { appId, isFavorite };
  }
}
