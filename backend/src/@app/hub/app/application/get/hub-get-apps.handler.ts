/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * SECURITY DIVERGENCE — do NOT remove this block on regeneration.
 * Threat: hubGetApps is a public launchpad read gated by hub.launchpad.access.
 * A client that supplies `constraint: { include: [{ association: 'application' }] }`
 * would trigger eager-loading of OAuthApplication, whose `secret` column is stored
 * as plaintext varchar.  The sanitizeIncludes() call below strips `include` from
 * BOTH queryStatement and constraint before forwarding to the service.
 * `where` / `order` / `limit` / `offset` are preserved; only `include` is dropped.
 * The systemic fix (type:password on secret) is tracked separately.
 *
 * MANUALLY MAINTAINED — H2.5 launchpad permission filter:
 * When a currentAccount is provided, the result is filtered server-side to only
 * include apps whose `hub.app.<code>.access` permission is present in
 * `currentAccount.dPermissions.all`. This prevents privileged app entries from
 * leaking to satellite sessions that lack the corresponding permission.
 * If currentAccount is absent or dPermissions is missing, no filter is applied
 * (graceful fallback for CLI / admin contexts).
 */
import { HubApp, IamAccount } from '@api/graphql';
import { HubGetAppsService } from '@app/hub/app';
import { HubAppFieldSchema, hubAppAccessPermissionName } from '@app/hub/app/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

/** Strip the `include` key from a QueryStatement without mutating the original. */
function sanitizeIncludes(statement: QueryStatement | undefined): QueryStatement | undefined {
  if (!statement) return statement;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { include: _dropped, ...safe } = statement as QueryStatement & { include?: unknown };
  return safe as QueryStatement;
}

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
    const apps = await this.getService.main(
      sanitizeIncludes(queryStatement),
      sanitizeIncludes(constraint),
      handlerMeta,
    );

    // ── H2.5 permission filter — fail-closed ─────────────────────────────────
    // No currentAccount or missing dPermissions.all → return empty list.
    // This prevents accidental exposure to unidentified callers.
    // dPermissions is typed JSON on IamAccount; narrow to its runtime shape here.
    const allowedPermissions = (currentAccount?.dPermissions as { all?: string[] } | undefined)
      ?.all;
    if (!allowedPermissions) return [];

    return apps.filter((app) =>
      allowedPermissions.includes(hubAppAccessPermissionName(app.code as string)),
    );
  }
}
