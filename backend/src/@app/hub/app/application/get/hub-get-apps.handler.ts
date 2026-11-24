/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 *
 * SECURITY DIVERGENCE — do NOT remove this block on regeneration.
 * Threat: hubGetApps is a public launchpad read gated by hub.launchpad.access.
 * A client that supplies an eager-load key — the legacy Sequelize
 * `include: [{ association: 'application' }]` OR the Aurora Query DSL
 * `relations: { application: true }` (F3 Drizzle port; BR-HUB-APP-016) —
 * would trigger eager-loading of OAuthApplication. Its `secret` field is
 * `type: 'password'` (bcrypt-hashed at rest, never returned in plaintext by
 * @Format), so this is defense in depth rather than a plaintext-exposure
 * hole — but the launchpad read has no legitimate need to eager-load
 * application at all. The hubSanitizeEagerLoads() call below (shared across
 * every hub/app read path — see @app/hub/app/shared) strips BOTH keys from
 * BOTH queryStatement and constraint before forwarding to the service.
 * `where` / `order` / `limit` / `offset` are preserved; only the eager-load keys drop.
 *
 * MANUALLY MAINTAINED — H2.5 launchpad permission filter:
 * When a currentAccount is provided, the result is filtered server-side to only
 * include apps whose `hub.app.<code>.access` permission is present in
 * `currentAccount.dPermissions.all`. This prevents privileged app entries from
 * leaking to satellite sessions that lack the corresponding permission.
 * If currentAccount is absent or dPermissions is missing, the guard FAILS
 * CLOSED and returns an empty list — there is no fallback path that skips
 * the filter.
 *
 * MANUALLY MAINTAINED — deactivated apps are omitted (BR-HUB-APP-018): an app with
 * `isActive === false` never reaches the launchpad, even when the caller holds its permission.
 *
 * @rule BR-HUB-APP-016 BR-HUB-APP-018
 */
import { HubApp, IamAccount } from '@api/graphql.js';
// Deep service import (NOT the '@app/hub/app' barrel) — see
// hub-create-app.handler.ts: self-barrel imports break under the hub e2e
// specs' deep-import-first module order (undefined entry in HubAppHandlers).
import { HubGetAppsService } from '@app/hub/app/application/get/hub-get-apps.service.js';
import { HubAppFieldSchema, hubAppAccessPermissionName } from '@app/hub/app/domain/index.js';
import { hubAssertNoAccountsReference, hubSanitizeEagerLoads } from '@app/hub/app/shared/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/**
 * Narrow slice of IamAccount consumed by the launchpad permission filter.
 * Uses Pick to stay decoupled from unrelated IAM fields while reusing the
 * canonical type definition rather than redeclaring the shape.
 */
type LaunchpadCaller = Pick<IamAccount, 'dPermissions'>;

@Injectable()
export class HubGetAppsHandler {
  constructor(private readonly getService: HubGetAppsService) {}

  @Format(HubAppFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
    // ─────────────────────────────────────────────────────────────────────────
    // MANUALLY MAINTAINED: currentAccount for per-app launchpad filter (H2.5)
    // Fail-closed: absent caller or absent dPermissions → return [] (FIX 5).
    // The real transports (resolver + controller) always provide a currentAccount
    // via @CurrentAccount(); this guard hardens hypothetical future callers.
    // ─────────────────────────────────────────────────────────────────────────
    currentAccount?: LaunchpadCaller,
  ): Promise<HubApp[]> {
    // Reject before sanitizing: a reference to `accounts` is an EXISTS oracle over IamAccount.
    hubAssertNoAccountsReference(queryStatement);
    hubAssertNoAccountsReference(constraint);

    const apps = await this.getService.main(
      hubSanitizeEagerLoads(queryStatement),
      hubSanitizeEagerLoads(constraint),
      handlerMeta,
    );

    // ── H2.5 permission filter — fail-closed ─────────────────────────────────
    // No currentAccount or missing dPermissions.all → return empty list.
    // This prevents accidental exposure to unidentified callers.
    // dPermissions is typed JSON on IamAccount; narrow to its runtime shape here.
    const allowedPermissions = (currentAccount?.dPermissions as { all?: string[] } | undefined)
      ?.all;
    if (!allowedPermissions) return [];

    return apps.filter(
      (app) =>
        app.isActive !== false &&
        allowedPermissions.includes(hubAppAccessPermissionName(app.code as string)),
    );
  }
}
