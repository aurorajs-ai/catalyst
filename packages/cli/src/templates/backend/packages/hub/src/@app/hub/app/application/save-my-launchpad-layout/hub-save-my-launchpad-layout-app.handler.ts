/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 *
 * MANUALLY MAINTAINED — hand-written body implementing the save-my-launchpad-layout
 * business logic. Re-apply after regen: correct input/return types, currentAccount injection,
 * account-scoped upsert loop, input guards.
 *
 * Design:
 *  - accountId comes EXCLUSIVELY from the JWT principal (currentAccount parameter,
 *    resolved by @CurrentAccount() in the resolver/controller). Any accountId present
 *    in the wire payload is IGNORED (IDOR hardening — BR-HUB-APP-ACCOUNT-001).
 *  - DoS guard first: item count is capped at MAX_LAUNCHPAD_ENTRIES before any DB work.
 *  - Per-entry validation before any DB work: UUID format, SMALLINT range, no duplicates.
 *  - Upsert per (appId, accountId): existing rows are UPDATED; missing rows are CREATED.
 *    isFavorite, x, y are always written from the payload (BR-HUB-APP-ACCOUNT-002).
 *  - sort field no longer exists on the pivot — never referenced here.
 */
import {
  HubSaveMyLaunchpadLayoutInput,
  HubSaveMyLaunchpadLayoutItemInput,
  IamAccount,
} from '@api/graphql.js';
import {
  HubCreateAppAccountService,
  HubFindAppAccountByIdService,
  HubUpdateAppAccountByIdService,
} from '@app/hub/app-account/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable } from '@nestjs/common';

/**
 * Maximum number of launchpad entries a single save may carry.
 * Mirrors DashboardSaveMyLayoutLayoutHandler.MAX_LAYOUT_ITEMS = 256.
 * Caps the per-save work (find + create/update loops) so a hostile or buggy client
 * cannot trigger an unbounded batch of DB writes in one request.
 */
const MAX_LAUNCHPAD_ENTRIES = 256;

/** PostgreSQL SMALLINT bounds — x and y are smallint columns on the pivot. */
const SMALLINT_MIN = -32768;
const SMALLINT_MAX = 32767;

/**
 * UUID pattern — accepts any RFC 4122 UUID (versions 1–5, any variant).
 * Eight hex — four — four — four — twelve, case-insensitive.
 */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Validates a single item's appId format.
 * Exported for direct unit testing of the guard logic.
 */
export function assertValidAppId(appId: string): void {
  if (!UUID_RE.test(appId)) {
    throw new BadRequestException({
      statusCode: 400,
      message: 'hub.launchpad.invalidAppId',
      params: { appId },
    });
  }
}

/**
 * Validates a single item's x/y position values (SMALLINT range or null).
 * Exported for direct unit testing of the guard logic.
 */
export function assertValidPosition(item: HubSaveMyLaunchpadLayoutItemInput): void {
  for (const [field, value] of [
    ['x', item.x],
    ['y', item.y],
  ] as const) {
    if (value == null) {
      // null means "unplaced" — the frontend falls back to flow placement. Valid.
      continue;
    }
    if (!Number.isInteger(value) || value < SMALLINT_MIN || value > SMALLINT_MAX) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'hub.launchpad.invalidPosition',
        params: { field, min: SMALLINT_MIN, max: SMALLINT_MAX },
      });
    }
  }
}

@Injectable()
export class HubSaveMyLaunchpadLayoutAppHandler {
  constructor(
    private readonly findByIdService: HubFindAppAccountByIdService,
    private readonly createService: HubCreateAppAccountService,
    private readonly updateByIdService: HubUpdateAppAccountByIdService,
  ) {}

  async main(
    payload: HubSaveMyLaunchpadLayoutInput,
    currentAccount: IamAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const items = payload.items ?? [];

    // ── 1. DoS guard — reject oversized payload before any DB work ───────────
    if (items.length > MAX_LAUNCHPAD_ENTRIES) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'hub.launchpad.tooManyEntries',
        params: { max: MAX_LAUNCHPAD_ENTRIES },
      });
    }

    // ── 2. Per-entry validation — reject malformed payload before any DB work ─
    // 2a. UUID format
    for (const item of items) {
      assertValidAppId(item.appId);
    }

    // 2b. Duplicate appId check
    const seen = new Set<string>();
    for (const item of items) {
      if (seen.has(item.appId)) {
        throw new BadRequestException({
          statusCode: 400,
          message: 'hub.launchpad.duplicateAppId',
          params: { appId: item.appId },
        });
      }
      seen.add(item.appId);
    }

    // 2c. SMALLINT range check on x/y
    for (const item of items) {
      assertValidPosition(item);
    }

    // ── 3. Upsert loop — accountId from the principal only (BR-HUB-APP-ACCOUNT-001) ─
    const accountId = currentAccount.id;

    for (const item of items) {
      const { appId, isFavorite, x, y } = item;

      const existing = await this.findByIdService.main(appId, accountId, undefined, handlerMeta);

      if (!existing) {
        // Lazy upsert — row does not exist yet: create with the full position state.
        await this.createService.main(
          { appId, accountId, isFavorite, x: x ?? null, y: y ?? null },
          handlerMeta,
        );
      } else {
        // Row exists — update isFavorite and position in place (BR-HUB-APP-ACCOUNT-002).
        await this.updateByIdService.main(
          { appId, accountId, isFavorite, x: x ?? null, y: y ?? null },
          undefined,
          handlerMeta,
        );
      }
    }

    return true;
  }
}
