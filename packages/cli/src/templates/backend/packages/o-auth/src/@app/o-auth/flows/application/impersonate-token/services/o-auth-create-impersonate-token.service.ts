import { OAuthCreateAccessTokenService } from '@app/o-auth/access-token';
import { OAuthCreateCredentialService } from '@app/o-auth/credential';
// Deep import (NOT the '@aurora/modules' barrel): the barrel transitively loads the
// authentication module's jwks-rsa/jose ESM chain, which ts-jest cannot parse — same reason the
// existing grant services (o-auth-create-token-password.service.ts, etc.) do it.
import {
  ACCOUNT_LOADER,
  type IAccountLoader,
  type IJwtSigner,
  JWT_SIGNER,
} from '@aurora/modules/authentication/domain/ports';
import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ImpersonationTargetNotFoundError } from '../../../domain/errors';
import type {
  OAuthCreateImpersonateTokenInput,
  OAuthCreateImpersonateTokenResponse,
} from '../../../domain/flows.types';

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
  constructor(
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
    // Refresh the target's dPermissions snapshot at issuance (BR-IAM-ACCOUNT-001, extended to
    // this 4th path by design D4) — same call the handler already made; fail-soft and idempotent,
    // so a second call costs a recompute, never a wrong result.
    const target = await this.accountLoader.loadById(input.targetAccountId, {
      refreshPermissions: true,
    });

    // Defensive re-check: the handler already validated existence/active/clientId, but a
    // vanishingly rare race (deletion between the handler's check and this call) must not
    // proceed to sign a token for a target that no longer resolves.
    if (!target) {
      throw new ImpersonationTargetNotFoundError();
    }

    // Sign ONE access token carrying the actor claim. No `ttlSeconds` override needed: the
    // signer defaults an `act`-bearing token to `JWT_IMPERSONATION_TTL_SECONDS` on its own
    // (design D2) — this service does not duplicate that config read.
    const access = await this.jwtSigner.signAccess({
      aci: target.id,
      act: { aci: input.requesterAccountId },
    });

    const accessTokenId = randomUUID();

    await this.createAccessToken.main({
      id: accessTokenId,
      clientId: target.clientId,
      accountId: target.id,
      token: access.token,
      name: null,
      isRevoked: false,
      expiresAt: access.expiresAt,
    });

    // Audit row (design D6/spec) — grantType IMPERSONATION, target as accountId, the real actor
    // as impersonatorAccountId, and NO refresh token reference.
    await this.createCredential.main({
      id: randomUUID(),
      grantType: 'IMPERSONATION',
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
