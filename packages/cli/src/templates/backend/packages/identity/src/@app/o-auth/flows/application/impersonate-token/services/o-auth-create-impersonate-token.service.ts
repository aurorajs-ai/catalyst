import { OAuthCredentialGrantTypeEnum } from '@api/graphql.js';
import { OAuthCreateAccessTokenService } from '@app/o-auth/access-token/index.js';
import { OAuthCreateCredentialService } from '@app/o-auth/credential/index.js';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/errors` is
// plain error classes, zero side-effects.
import { TokenIssuanceDisabledError } from '@aurora/modules/authentication/domain/errors/index.js';
import {
  ACCOUNT_LOADER,
  type IAccountLoader,
  type IJwtSigner,
  JWT_SIGNER,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import {
  ImpersonationAudienceRefusedError,
  ImpersonationTargetNoClientError,
  ImpersonationTargetNotFoundError,
  ImpersonationUnavailableError,
} from '../../../domain/errors/index.js';
import type {
  OAuthCreateImpersonateTokenInput,
  OAuthCreateImpersonateTokenResponse,
} from '../../../domain/flows.types.js';

/**
 * Issuance + persistence for a successful impersonation (design D4). The handler
 * (`OAuthCreateImpersonateTokenHandler`) already ran the three vetoes and the
 * existence/active/clientId checks against its OWN load of the target; this service performs
 * its own (idempotent, fail-soft) load again — same pattern as the three grant services, each of
 * which owns its own `accountLoader.loadById(..., { refreshPermissions: true })` call rather than
 * receiving a pre-loaded aggregate from the handler.
 *
 * Persists ONLY an access token + one audit row — deliberately NO refresh token, per D4: an
 * impersonation credential is non-renewable by construction.
 */
@Injectable()
export class OAuthCreateImpersonateTokenService {
  private readonly logger = new Logger(OAuthCreateImpersonateTokenService.name);

  constructor(
    private readonly configService: ConfigService,
    @Inject(ACCOUNT_LOADER)
    private readonly accountLoader: IAccountLoader,
    @Inject(JWT_SIGNER)
    private readonly jwtSigner: IJwtSigner,
    private readonly createAccessToken: OAuthCreateAccessTokenService,
    private readonly createCredential: OAuthCreateCredentialService,
  ) {}

  async main(
    input: OAuthCreateImpersonateTokenInput,
  ): Promise<OAuthCreateImpersonateTokenResponse> {
    // The signed token inherits the requester's audience, so a requester holding the MCP-resource
    // token (a credential held by a third party) must not mint one. The authentication layer
    // already refuses that token here; this keeps the refusal explicit if that layer is bypassed.
    const mcpResourceUrl = this.configService.get<string>('MCP_RESOURCE_URL')?.trim();
    if (mcpResourceUrl && input.requesterAudience === mcpResourceUrl) {
      throw new ImpersonationAudienceRefusedError();
    }

    // Refresh the target's dPermissions and dTenants snapshots at issuance (BR-IAM-ACCOUNT-001,
    // extended to this 4th path by design D4) — same call the handler already made; fail-soft
    // and idempotent, so a second call costs a recompute, never a wrong result. Impersonation
    // issues a token through the same ACCOUNT_LOADER port as the three grants, so it must not
    // hand out a stale tenant scope either.
    const target = await this.accountLoader.loadById(input.targetAccountId, {
      refreshPermissions: true,
      refreshTenants: true,
    });

    // Defensive re-check: the handler already validated existence/active/clientId, but a
    // vanishingly rare race (deletion, deactivation, or a clientId going null between the
    // handler's check and this call) must not proceed to sign a token for a target the handler
    // would have refused. S3 fix (judgment day, round 1): this used to check ONLY `!target`,
    // so a target deactivated in that window still got a signed impersonation token, and a
    // target whose clientId went null surfaced as a raw NOT NULL insert failure (500) instead
    // of the documented typed refusal below — both branches now mirror the handler's checks.
    if (!target || !target.isActive) {
      throw new ImpersonationTargetNotFoundError();
    }

    if (!target.clientId) {
      throw new ImpersonationTargetNoClientError();
    }

    // The token inherits the operator's own audience (no client authentication here). Without one
    // the principal did not come from a token, so there is no session to impersonate from.
    if (!input.requesterAudience) {
      throw new ImpersonationUnavailableError();
    }

    // The row id is generated first because it is the JWT `jti`: the guard resolves the row from
    // it on every request, which is also what makes this token revocable.
    const accessTokenId = randomUUID();

    // Sign ONE access token carrying the actor claim. No `ttlSeconds` override needed: the
    // signer defaults an `act`-bearing token to `JWT_IMPERSONATION_TTL_SECONDS` on its own
    // (design D2) — this service does not duplicate that config read.
    //
    // C3 fix (judgment day, round 1): outside local-provider mode `signAccess` refuses, because
    // token issuance is disabled for the active mode — the transports are registered
    // unconditionally regardless of OAUTH_STRATEGY, so this is a real, reachable path, not a
    // theoretical one. Translated into the same typed-error taxonomy the rest of this flow uses
    // (503 + the mode message), rather than left to fall through as an unhandled 500. See
    // `design.md` — "Mode limitation" note.
    //
    // C12 fix (judgment day, round 2): ONLY that refusal is translated. The previous blanket
    // `catch` also reported a genuine signing failure — an unreadable or invalid private key, a
    // defect in the JWT library — as the mode limitation, discarding the original error and
    // logging it nowhere: an operator debugging a broken key was told the feature is unavailable
    // in this mode, which is false. Anything else is logged with its cause and re-thrown so it
    // surfaces as the genuine 500 it is.
    let access;
    try {
      access = await this.jwtSigner.signAccess({
        sub: target.id,
        jti: accessTokenId,
        clientId: input.requesterAudience,
        act: { sub: input.requesterAccountId },
      });
    } catch (error) {
      if (error instanceof TokenIssuanceDisabledError) {
        throw new ImpersonationUnavailableError();
      }

      this.logger.error(
        `[OAuthCreateImpersonateTokenService] signing an impersonation access token failed for target ${input.targetAccountId}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }

    await this.createAccessToken.main({
      id: accessTokenId,
      clientId: target.clientId,
      accountId: target.id,
      isRevoked: false,
      expiresAt: access.expiresAt,
    });

    // Audit row (design D6/spec) — grantType IMPERSONATION, target as accountId, the real actor
    // as impersonatorAccountId, and NO refresh token reference.
    await this.createCredential.main({
      id: randomUUID(),
      grantType: OAuthCredentialGrantTypeEnum.IMPERSONATION,
      accountId: target.id,
      impersonatorAccountId: input.requesterAccountId,
      accessTokenId,
      refreshTokenId: null,
      // F11 (security review, gate 12.2): truncate symmetrically with userAgent below —
      // ipAddress is varchar(45) on the credential row (covers IPv6 + zone-id suffix per the
      // YAML), and an untruncated value would fail the insert instead of degrading gracefully.
      ipAddress: truncate(input.ipAddress, 45),
      userAgent: truncate(input.userAgent, 255),
    });

    return {
      accessToken: access.token,
      tokenType: 'Bearer',
      expiresIn: secondsUntil(access.expiresAt),
    };
  }
}

function truncate(value: string | null, max: number): string | null {
  if (value === null) return null;
  return value.length > max ? value.slice(0, max) : value;
}

function secondsUntil(date: Date): number {
  return Math.max(0, Math.floor((date.getTime() - Date.now()) / 1000));
}
