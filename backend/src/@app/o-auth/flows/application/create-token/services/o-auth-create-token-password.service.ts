import { OAuthClientGrantTypeEnum, OAuthCredentialGrantTypeEnum } from '@api/graphql.js';
import { OAuthCreateAccessTokenService } from '@app/o-auth/access-token/index.js';
import { OAuthFindApplicationService } from '@app/o-auth/application/index.js';
import { OAuthCreateCredentialService } from '@app/o-auth/credential/index.js';
import { OAuthCreateRefreshTokenService } from '@app/o-auth/refresh-token/index.js';
import { oAuthHashRefreshToken, oAuthResolveApplicationClient } from '@app/o-auth/shared/index.js';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import {
  ACCOUNT_LOADER,
  CREDENTIAL_VERIFIER,
  type IAccountLoader,
  type ICredentialVerifier,
  type IJwtSigner,
  JWT_SIGNER,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { InvalidGrantError } from '../../../domain/errors/index.js';
import type {
  OAuthCreateTokenPasswordInput,
  OAuthCreateTokenResponse,
} from '../../../domain/flows.types.js';

@Injectable()
export class OAuthCreateTokenPasswordService {
  constructor(
    @Inject(CREDENTIAL_VERIFIER)
    private readonly credentialVerifier: ICredentialVerifier,
    @Inject(JWT_SIGNER)
    private readonly jwtSigner: IJwtSigner,
    @Inject(ACCOUNT_LOADER)
    private readonly accountLoader: IAccountLoader,
    private readonly findApplication: OAuthFindApplicationService,
    private readonly createAccessToken: OAuthCreateAccessTokenService,
    private readonly createRefreshToken: OAuthCreateRefreshTokenService,
    private readonly createCredential: OAuthCreateCredentialService,
  ) {}

  async main(payload: OAuthCreateTokenPasswordInput): Promise<OAuthCreateTokenResponse> {
    // 1. Authenticate the application (Basic auth client_id = OAuthApplication.code) and
    // resolve the technical OAuthClient for the PASSWORD grant. Raises invalid_client /
    // unauthorized_client per RFC 6749 §5.2.
    const client = await oAuthResolveApplicationClient(this.findApplication, {
      clientId: payload.clientId,
      clientSecret: payload.clientSecret,
      grantType: OAuthClientGrantTypeEnum.PASSWORD,
    });

    // 2. Verify resource-owner credentials. All failure modes (user-not-found,
    // password-mismatch, inactive-account) collapse to a single `null` to prevent
    // enumeration attacks (RFC 6819 §5.3.4).
    const verified = await this.credentialVerifier.verify(payload.username, payload.password);
    if (!verified) throw new InvalidGrantError();

    // 3. Confirm the account is still loadable. Catches edge cases where the user exists
    // but the account was deleted between verify() and load().
    // Also refreshes dPermissions and dTenants from the account's current roles/tenant
    // assignment (opt-in recompute paths on the IAccountLoader port). Fail-soft: the loader
    // never throws on a refresh failure — it returns the stored snapshot and logs the error.
    const account = await this.accountLoader.loadById(verified.accountId, {
      refreshPermissions: true,
      refreshTenants: true,
    });
    if (!account) throw new InvalidGrantError();

    // 4. Sign the access JWT + opaque refresh token. The access row id is generated first because
    // it is the JWT `jti`: the guard resolves the row from it on every request.
    const accessTokenId = randomUUID();
    const refreshTokenId = randomUUID();

    const access = await this.jwtSigner.signAccess({
      sub: account.id,
      jti: accessTokenId,
      clientId: payload.clientId,
    });
    const refresh = await this.jwtSigner.signRefresh();

    // 5. Persist all three rows. Best-effort sequential — no transaction. If a later
    // step fails, the retention job (Group 11) will purge the orphans by TTL.
    // Neither token value is stored: the access JWT is verified by signature and its row, the
    // refresh token only by its digest. A password grant starts a new rotation family.
    await this.createAccessToken.main({
      id: accessTokenId,
      clientId: client.id,
      accountId: account.id,
      isRevoked: false,
      expiresAt: access.expiresAt,
    });

    await this.createRefreshToken.main({
      id: refreshTokenId,
      accessTokenId,
      tokenHash: oAuthHashRefreshToken(refresh.token),
      familyId: randomUUID(),
      isRevoked: false,
      expiresAt: refresh.expiresAt,
    });

    await this.createCredential.main({
      id: randomUUID(),
      grantType: OAuthCredentialGrantTypeEnum.PASSWORD,
      accountId: account.id,
      accessTokenId,
      refreshTokenId,
      ipAddress: payload.ipAddress,
      userAgent: truncate(payload.userAgent, 255),
    });

    return {
      access_token: access.token,
      token_type: 'Bearer',
      expires_in: secondsUntil(access.expiresAt),
      refresh_token: refresh.token,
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
