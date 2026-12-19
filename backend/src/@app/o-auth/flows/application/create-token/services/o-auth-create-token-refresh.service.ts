import { OAuthAccessToken, OAuthCredentialGrantTypeEnum, OAuthRefreshToken } from '@api/graphql.js';
import {
  OAuthCreateAccessTokenService,
  OAuthDrizzleAccessTokenRepository,
} from '@app/o-auth/access-token/index.js';
import { OAuthFindApplicationService } from '@app/o-auth/application/index.js';
import { OAuthCreateCredentialService } from '@app/o-auth/credential/index.js';
import {
  OAuthCreateRefreshTokenService,
  OAuthDrizzleRefreshTokenRepository,
} from '@app/o-auth/refresh-token/index.js';
import { oAuthAuthenticateApplication, oAuthHashRefreshToken } from '@app/o-auth/shared/index.js';
import type { QueryStatement } from '@aurorajs.dev/core-back';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import {
  ACCOUNT_LOADER,
  JWT_SIGNER,
  type IAccountLoader,
  type IJwtSigner,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  InvalidGrantError,
  InvalidTargetError,
  UnauthorizedClientError,
} from '../../../domain/errors/index.js';
import type {
  OAuthCreateTokenRefreshInput,
  OAuthCreateTokenResponse,
} from '../../../domain/flows.types.js';
import { oAuthSetGrantAccountIdentity } from '../../../domain/o-auth-set-grant-account-identity.js';

@Injectable()
export class OAuthCreateTokenRefreshService {
  constructor(
    @Inject(JWT_SIGNER)
    private readonly jwtSigner: IJwtSigner,
    @Inject(ACCOUNT_LOADER)
    private readonly accountLoader: IAccountLoader,
    private readonly findApplication: OAuthFindApplicationService,
    private readonly refreshTokenRepo: OAuthDrizzleRefreshTokenRepository,
    private readonly accessTokenRepo: OAuthDrizzleAccessTokenRepository,
    private readonly createAccessToken: OAuthCreateAccessTokenService,
    private readonly createRefreshToken: OAuthCreateRefreshTokenService,
    private readonly createCredential: OAuthCreateCredentialService,
  ) {}

  /**
   * @rule BR-OAUTH-CLIENT-001 — an inactive issuing client fails the binding check (step 4).
   * @rule BR-OAUTH-REFRESHTOKEN-002 — the rotation (step 6) revokes the old pair atomically; the
   * new pair keeps the audience of the one it replaces.
   */
  async main(payload: OAuthCreateTokenRefreshInput): Promise<OAuthCreateTokenResponse> {
    // 1. Authenticate the application by its declared method (public: client_id only;
    // confidential: Basic credentials) — do NOT filter by grantType. RFC 6749 §6: the refresh
    // token is bound to the issuing client, so the server must verify THAT binding, not require a
    // REFRESH_TOKEN-typed client. Raises invalid_client on unknown code, secret mismatch or a
    // method that does not match the declaration (RFC 6749 §5.2).
    // oAuthAuthenticateApplication eager-loads `clients` (DSL: relations: { clients: true }).
    const application = await oAuthAuthenticateApplication(this.findApplication, {
      clientId: payload.clientId,
      clientSecret: payload.clientSecret,
      clientAuthMethod: payload.clientAuthMethod,
    });

    // 2. Look up the refresh token by the digest of the presented value (only the digest is
    // stored). Unknown and expired collapse to a single `invalid_grant`.
    const refreshRow = await this.findRefreshToken(payload.refreshToken);
    if (!refreshRow) throw new InvalidGrantError();
    // Drizzle rows carry timestamps as ISO strings (schema mode:'string'); normalize via Date.
    if (refreshRow.expiresAt && new Date(refreshRow.expiresAt).getTime() < Date.now()) {
      throw new InvalidGrantError();
    }

    // Reuse: a revoked token was already rotated (or logged out), so presenting it again means
    // the chain leaked. Kill every refresh token born from the same code exchange and the access
    // tokens paired with them.
    if (refreshRow.isRevoked) {
      const accessTokenIds = await this.refreshTokenRepo.revokeByAuthorizationCode(
        refreshRow.authorizationCodeId,
      );
      await this.accessTokenRepo.revokeByIds(accessTokenIds);
      throw new InvalidGrantError();
    }

    // 3. Verify the linked access token row exists and is still live: account-wide revocation
    // revokes access rows and refresh rows in two statements, so a live refresh row can briefly
    // point at an access row that is already revoked.
    const accessRow: OAuthAccessToken | null = await this.accessTokenRepo.findById(
      refreshRow.accessTokenId,
    );
    if (!accessRow || accessRow.isRevoked) throw new InvalidGrantError();

    // 4. Binding check (RFC 6749 §10.4): confirm the issuing client belongs to the
    // authenticated application. The application was loaded with `clients` eager-loaded
    // (via oAuthAuthenticateApplication → relations: { clients: true }), so this
    // is an in-memory check — no extra DB round-trip. An inactive issuing client counts as one
    // that does not belong: an inactive client is treated as nonexistent in every token grant.
    const issuingClientBelongsToApp = (application.clients ?? []).some(
      (client) => client?.id === accessRow.clientId && client.isActive,
    );
    if (!issuingClientBelongsToApp) throw new UnauthorizedClientError();

    const issuingClientId = accessRow.clientId;
    const accountId = accessRow.accountId;

    // RFC 8707: a refresh keeps the audience of the pair it rotates. A resource presented here
    // must equal it, and is refused BEFORE the rotation below so nothing is revoked on a mismatch.
    const audience = accessRow.audience ?? null;
    if (payload.resource !== undefined && payload.resource !== (audience ?? undefined)) {
      throw new InvalidTargetError();
    }

    // The refresh token and its binding are validated: the account it names is the actor of the
    // dPermissions refresh the load below may write.
    oAuthSetGrantAccountIdentity(accountId);

    // 5. Confirm the account is still loadable and active.
    // Also refreshes dPermissions and dTenants from the account's current roles/tenant
    // assignment (opt-in recompute paths on the IAccountLoader port). Fail-soft: the loader
    // never throws on a refresh failure — it returns the stored snapshot and logs the error.
    const account = await this.accountLoader.loadById(accountId, {
      refreshPermissions: true,
      refreshTenants: true,
    });
    if (!account || !account.isActive) throw new InvalidGrantError();

    // 6. Single-use rotation (RFC 6819 §5.2.2.3): the conditional update lets exactly one request
    // revoke the old token. The loser of a race gets `invalid_grant` and nothing else happens: the
    // chain is NOT revoked, because it is indistinguishable from two tabs of one browser
    // refreshing at once. The old access row is revoked BEFORE issuing the new pair: if issuing
    // fails afterwards the user is left without a session, which beats two live sessions.
    const rotated = await this.refreshTokenRepo.revokeIfActive(refreshRow.id);
    if (!rotated) throw new InvalidGrantError();
    await this.accessTokenRepo.revokeByIds([accessRow.id]);

    // 7. Issue new access + refresh. The access row id is generated first because it is the JWT
    // `jti`: the guard resolves the row from it on every request.
    const newAccessTokenId = randomUUID();
    const newRefreshTokenId = randomUUID();

    const newAccess = await this.jwtSigner.signAccess({
      sub: account.id,
      jti: newAccessTokenId,
      clientId: application.code,
      audience: audience ?? undefined,
    });
    const newRefresh = await this.jwtSigner.signRefresh();

    await this.createAccessToken.main({
      id: newAccessTokenId,
      clientId: issuingClientId,
      accountId: account.id,
      audience,
      isRevoked: false,
      expiresAt: newAccess.expiresAt,
    });

    await this.createRefreshToken.main({
      id: newRefreshTokenId,
      accessTokenId: newAccessTokenId,
      tokenHash: oAuthHashRefreshToken(newRefresh.token),
      authorizationCodeId: refreshRow.authorizationCodeId,
      isRevoked: false,
      expiresAt: newRefresh.expiresAt,
    });

    await this.createCredential.main({
      id: randomUUID(),
      grantType: OAuthCredentialGrantTypeEnum.REFRESH_TOKEN,
      accountId: account.id,
      accessTokenId: newAccessTokenId,
      refreshTokenId: newRefreshTokenId,
      ipAddress: payload.ipAddress,
      userAgent: truncate(payload.userAgent, 255),
    });

    return {
      access_token: newAccess.token,
      token_type: 'Bearer',
      expires_in: secondsUntil(newAccess.expiresAt),
      refresh_token: newRefresh.token,
    };
  }

  /** Find a refresh token row by the digest of the presented value. Returns null when not found. */
  private async findRefreshToken(token: string): Promise<OAuthRefreshToken | null> {
    return await this.refreshTokenRepo.find({
      queryStatement: {
        where: { tokenHash: { eq: oAuthHashRefreshToken(token) } },
      } satisfies QueryStatement,
    });
  }
}

function truncate(value: string | null, max: number): string | null {
  if (value === null) return null;
  return value.length > max ? value.slice(0, max) : value;
}

function secondsUntil(date: Date): number {
  return Math.max(0, Math.floor((date.getTime() - Date.now()) / 1000));
}
