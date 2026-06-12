/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * MANUALLY MAINTAINED — handler body implementing the toggle-favorite business logic.
 * Re-apply after regen: payload type, currentAccount injection, lazy upsert logic.
 */
import { HubToggleFavoriteAppInput, HubToggleFavoriteResult, IamAccount } from '@api/graphql';
import {
  HubCreateAppAccountService,
  HubFindAppAccountByIdService,
  HubUpdateAppAccountByIdService,
} from '@app/hub/app-account';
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
    handlerMeta?: any,
  ): Promise<HubToggleFavoriteResult> {
    const { appId } = payload;
    const accountId = currentAccount.id;

    // Check if a preference row already exists for (appId, accountId)
    const existing = await this.findByIdService.main(appId, accountId, undefined, handlerMeta);

    if (!existing) {
      // Lazy upsert — no row yet: create with isFavorite: true
      await this.createService.main(
        { appId, accountId, isFavorite: true, sort: null },
        handlerMeta,
      );
    } else {
      // Row exists — flip the flag, reset sort to null.
      // The app is moving to a new group (favorites ↔ others); its previous sort
      // position in the old group is meaningless in the new group. Setting sort: null
      // places it at the end via the global HubApp.sort fallback (FIX 4).
      const currentFavorite: boolean = existing['isFavorite'] ?? (existing as any).isFavorite;
      await this.updateByIdService.main(
        { appId, accountId, isFavorite: !currentFavorite, sort: null },
        undefined,
        handlerMeta,
      );
    }

    // Re-read the row to return the confirmed new state
    const updated = await this.findByIdService.main(appId, accountId, undefined, handlerMeta);
    const isFavorite: boolean = updated
      ? (updated['isFavorite'] ?? (updated as any).isFavorite)
      : true;

    return { appId, isFavorite };
  }
}
