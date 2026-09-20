import {
  ACCOUNT_LOADER,
  type IAccountLoader,
} from '@aurora/modules/authentication/domain/ports/index.js';
import {
  TOOLS_KEY_VALUE_CONFIG,
  type IToolsKeyValueConfig,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  ImpersonationChainError,
  ImpersonationPermissionRefreshFailedError,
  ImpersonationSelfError,
  ImpersonationTargetNoClientError,
  ImpersonationTargetNotFoundError,
  ImpersonationTargetPrivilegedError,
} from '../../domain/errors/index.js';
import type {
  OAuthCreateImpersonateTokenInput,
  OAuthCreateImpersonateTokenResponse,
} from '../../domain/flows.types.js';
import {
  permissionGrantsPrivilege,
  resolveImpersonationPrivilegeDenylist,
} from '../../domain/impersonation-privilege-denylist.js';
import { OAuthCreateImpersonateTokenService } from './services/o-auth-create-impersonate-token.service.js';

/**
 * Composite handler for the impersonate-token flow — one business flow, two transports
 * (design D1). Both `OAuthCreateImpersonateTokenController` (REST `POST /api/o-auth/impersonate`)
 * and `OAuthCreateImpersonateTokenResolver` (GraphQL `oAuthCreateImpersonateToken` mutation) parse
 * their on-wire shape into an `OAuthCreateImpersonateTokenInput` and call `handler.main(input)`.
 *
 * This handler owns the three anti-escalation vetoes (design D5) and the target
 * existence/active/clientId refusal. It deliberately performs its OWN account load — unlike the
 * `/token` composite handler, which does zero repository access — because V1 needs the target's
 * permission snapshot BEFORE deciding whether the service (issuance + audit write) may run at
 * all. `OAuthCreateImpersonateTokenService` owns the actual issuance and persistence and performs
 * its own (idempotent, fail-soft) load for that purpose — see design D4/D5.
 *
 * Order: V2 and V3 first (cheap, no I/O, no data leak) — then the target load (with the STRICT
 * permission-refresh flag, D4/F3) — then not-found/inactive (same error class, D5) — then
 * no-client — then V1, evaluated against the JUST-refreshed snapshot, never a stale one.
 *
 * F3 fix (security review, gate 12.2): the load below requests `refreshPermissions: 'strict'`,
 * NOT the fail-soft `true` the token-issuance grants use. V1 is a security veto — if the refresh
 * that is supposed to make its snapshot authoritative silently failed and fell back to a stale
 * one, V1 could miss a since-revoked privilege grant and fail OPEN. Strict mode makes
 * `IAccountLoader.loadById` reject instead of falling back, and this handler turns that rejection
 * into `ImpersonationPermissionRefreshFailedError` (503) — the whole request fails CLOSED rather
 * than proceeding on data it cannot vouch for.
 *
 * F2 fix (security review, gate 12.2): V1 broadened from a single permission
 * (`oAuth.credential.impersonalize`) to a DENY-LIST of privilege-granting permissions — see
 * `../../domain/impersonation-privilege-denylist.ts` for the list, the matching predicate, and
 * the operator-tunable override (read from the `tools` key-value store via `TOOLS_KEY_VALUE_CONFIG`,
 * failing CLOSED to the hard-coded default on any absence/error/malformation).
 */
@Injectable()
export class OAuthCreateImpersonateTokenHandler {
  private readonly logger = new Logger(OAuthCreateImpersonateTokenHandler.name);

  constructor(
    @Inject(ACCOUNT_LOADER)
    private readonly accountLoader: IAccountLoader,
    @Inject(TOOLS_KEY_VALUE_CONFIG)
    private readonly toolsConfig: IToolsKeyValueConfig,
    private readonly service: OAuthCreateImpersonateTokenService,
  ) {}

  async main(
    input: OAuthCreateImpersonateTokenInput,
  ): Promise<OAuthCreateImpersonateTokenResponse> {
    // V2 — impersonation chains are forbidden regardless of the target. Truthiness check, NOT
    // `!== null` (F4 fix): a strategy adapter that forgets to normalize `impersonatedBy` would
    // surface `undefined` rather than `null`, and a strict `!== null` check would then treat
    // every such request as an already-impersonated session — refusing it unconditionally. The
    // truthiness check treats `undefined` the same as `null`: no actor, not chained.
    if (input.requesterImpersonatedBy) {
      throw new ImpersonationChainError();
    }

    // V3 — self-impersonation is a no-op that would still mint a token and pollute the audit log.
    if (input.targetAccountId === input.requesterAccountId) {
      throw new ImpersonationSelfError();
    }

    // D4/F3 — refresh the target's denormalized permission snapshot at the point of load, so V1
    // below reads current data, not a stale one (BR-IAM-ACCOUNT-001 extended to this 4th path).
    // 'strict': a refresh failure must fail this request CLOSED, never silently serve stale data
    // to the veto that follows.
    let target;
    try {
      target = await this.accountLoader.loadById(input.targetAccountId, {
        refreshPermissions: 'strict',
      });
    } catch {
      throw new ImpersonationPermissionRefreshFailedError();
    }

    // Unknown or inactive target: same error class — the refusal must not reveal which applied.
    if (!target || !target.isActive) {
      throw new ImpersonationTargetNotFoundError();
    }

    if (!target.clientId) {
      throw new ImpersonationTargetNoClientError();
    }

    // V1 (F2) — the target holds SOME permission that would let it mint privilege from inside the
    // impersonated session (not just the founding `oAuth.credential.impersonalize` literal).
    // Evaluated AFTER the refresh above, which is now guaranteed to have either succeeded or
    // already thrown — the deny-list check below always reads a fresh snapshot.
    const denylist = await resolveImpersonationPrivilegeDenylist(this.toolsConfig, this.logger);
    if (
      target.dPermissions.all.some((permission) => permissionGrantsPrivilege(permission, denylist))
    ) {
      throw new ImpersonationTargetPrivilegedError();
    }

    return this.service.main(input);
  }
}
