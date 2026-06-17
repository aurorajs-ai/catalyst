/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * MANUALLY MAINTAINED — handler body implementing the reorder-apps business logic.
 * Re-apply after regen: payload type, currentAccount injection, lazy upsert loop.
 */
import { HubReorderAppsInput, IamAccount } from '@api/graphql';
import {
  HubCreateAppAccountService,
  HubFindAppAccountByIdService,
  HubUpdateAppAccountByIdService,
} from '@app/hub/app-account';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable } from '@nestjs/common';

/**
 * UUID pattern — accepts any RFC 4122 UUID (any version/variant).
 * Eight hex chars — four — four — four — twelve, case-insensitive.
 */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Maximum number of appIds accepted per reorder call. Prevents smallint sort overflow. */
const MAX_REORDER_LENGTH = 200;

@Injectable()
export class HubReorderAppsAppHandler {
  constructor(
    private readonly findByIdService: HubFindAppAccountByIdService,
    private readonly createService: HubCreateAppAccountService,
    private readonly updateByIdService: HubUpdateAppAccountByIdService,
  ) {}

  async main(
    payload: HubReorderAppsInput,
    currentAccount: IamAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const { appIds } = payload;
    const accountId = currentAccount.id;

    // ── FIX 5: input hardening — reject before ANY DB work ──────────────────
    // 1. Length guard: sort is stored as an integer; 200 entries is a practical ceiling
    //    that prevents runaway pivot-row creation in a single request.
    if (appIds.length > MAX_REORDER_LENGTH) {
      throw new BadRequestException(
        `reorder-apps: appIds exceeds maximum length of ${MAX_REORDER_LENGTH}`,
      );
    }
    // 2. Duplicate guard: duplicates would produce two writes for the same row,
    //    with the second overwriting the first — result is non-deterministic sort.
    const unique = new Set(appIds);
    if (unique.size !== appIds.length) {
      throw new BadRequestException('reorder-apps: appIds contains duplicate entries');
    }
    // 3. UUID format guard: the column is uuid type in PostgreSQL — a malformed value
    //    would either throw a DB error or (if cast) corrupt sort data.
    if (!appIds.every((id) => UUID_RE.test(id))) {
      throw new BadRequestException('reorder-apps: appIds contains non-UUID entries');
    }

    // Walk the list and lazily upsert each (appId, accountId) row with sort = index
    for (let index = 0; index < appIds.length; index++) {
      const appId = appIds[index];

      const existing = await this.findByIdService.main(appId, accountId, undefined, handlerMeta);

      if (!existing) {
        // Create a new preference row with the personal sort; isFavorite defaults to false
        await this.createService.main(
          { appId, accountId, isFavorite: false, sort: index },
          handlerMeta,
        );
      } else {
        // Update the existing row's sort; preserve isFavorite
        await this.updateByIdService.main(
          { appId, accountId, sort: index },
          undefined,
          handlerMeta,
        );
      }
    }

    return true;
  }
}
