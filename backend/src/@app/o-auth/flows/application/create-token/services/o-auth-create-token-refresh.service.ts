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
import { oAuthAuthenticateApplication } from '@app/o-auth/shared/index.js';
import { unsafeAllowMaskedPropertyQuery, type QueryStatement } from '@aurorajs.dev/core-back';
// Deep import (NOT the '@aurora/modules' barrel): the barrel transitively loads the
// authentication module's jwks-rsa/jose ESM chain, which ts-jest cannot parse — the
// ports sub-barrel is pure tokens/interfaces (same precedent as the barrel-cycle
// deep-import fix; see memory 'Jest + @Auth ESM limitation').
import {
  ACCOUNT_LOADER,
  JWT_SIGNER,
  type IAccountLoader,
  type IJwtSigner,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { InvalidGrantError, UnauthorizedClientError } from '../../../domain/errors/index.js';
import type {
  OAuthCreateTokenRefreshInput,
  OAuthCreateTokenResponse,
} from '../../../domain/flows.types.js';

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

  async main(payload: OAuthCreateTokenRefreshInput): Promise<OAuthCreateTokenResponse> {
    // 1. Authenticate the application by Basic credentials only — do NOT filter by
    // grantType. RFC 6749 §6: the refresh token is bound to the issuing client, so
    // the server must verify THAT binding, not require a REFRESH_TOKEN-typed client.
    // Raises invalid_client on unknown code or secret mismatch (RFC 6749 §5.2).
    // oAuthAuthenticateApplication eager-loads `clients` (DSL: relations: { clients: true }).
    const application = await oAuthAuthenticateApplication(this.findApplication, {
      clientId: payload.clientId,
      clientSecret: payload.clientSecret,
    });

    // 2. Look up the refresh token by its `token` value. All failure modes (unknown,
    // expired, revoked) collapse to a single `invalid_grant`.
    const refreshRow = await this.findRefreshToken(payload.refreshToken);
    if (!refreshRow) throw new InvalidGrantError();
    if (refreshRow.isRevoked) throw new InvalidGrantError();
    // Drizzle rows carry timestamps as ISO strings (schema mode:'string'); normalize via Date.
    if (refreshRow.expiresAt && new Date(refreshRow.expiresAt).getTime() < Date.now()) {
      throw new InvalidGrantError();
    }

    // 3. Verify the linked access token row exists.
    const accessRow: OAuthAccessToken | null = await this.accessTokenRepo.findById(
      refreshRow.accessTokenId,
    );
    if (!accessRow) throw new InvalidGrantError();

    // 4. Binding check (RFC 6749 §10.4): confirm the issuing client belongs to the
    // authenticated application. The application was loaded with `clients` eager-loaded
    // (via oAuthAuthenticateApplication → relations: { clients: true }), so this
    // is an in-memory check — no extra DB round-trip.
    const issuingClientBelongsToApp = (application.clients ?? []).some(
      (client) => client?.id === accessRow.clientId,
    );
    if (!issuingClientBelongsToApp) throw new UnauthorizedClientError();

    const issuingClientId = accessRow.clientId;
    const accountId = accessRow.accountId;

    // 5. Confirm the account is still loadable.
    // Also refreshes dPermissions and dTenants from the account's current roles/tenant
    // assignment (opt-in recompute paths on the IAccountLoader port). Fail-soft: the loader
    // never throws on a refresh failure — it returns the stored snapshot and logs the error.
    const account = await this.accountLoader.loadById(accountId, {
      refreshPermissions: true,
      refreshTenants: true,
    });
    if (!account) throw new InvalidGrantError();

    // 6. Single-use rotation (RFC 6819 §5.2.2.3): mark BOTH old tokens as revoked
    // BEFORE issuing new ones. If the new-issue step fails after revocation, the user
    // is left without a session — better than leaving an old token valid alongside.
    await this.refreshTokenRepo.updateById({ id: refreshRow.id, isRevoked: true });
    await this.accessTokenRepo.updateById({ id: accessRow.id, isRevoked: true });

    // 7. Issue new access + refresh.
    const newAccess = await this.jwtSigner.signAccess({ aci: account.id });
    const newRefresh = await this.jwtSigner.signRefresh();

    const newAccessTokenId = randomUUID();
    const newRefreshTokenId = randomUUID();

    await this.createAccessToken.main({
      id: newAccessTokenId,
      clientId: issuingClientId,
      accountId: account.id,
      token: newAccess.token,
      name: null,
      isRevoked: false,
      expiresAt: newAccess.expiresAt,
    });

    await this.createRefreshToken.main({
      id: newRefreshTokenId,
      accessTokenId: newAccessTokenId,
      token: newRefresh.token,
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

  /** Find a refresh token row by its plaintext token value. Returns null when not found. */
  private async findRefreshToken(token: string): Promise<OAuthRefreshToken | null> {
    return await this.refreshTokenRepo.find({
      queryStatement: { where: { token: { eq: token } } } satisfies QueryStatement,
      // masked-property-query-guard: `token` is `type: 'secret'` on OAuthRefreshToken. RFC 6749
      // §6 requires resolving the row by the EXACT presented token — there is no other column to
      // look it up by — so this lookup is exempted, named and reasoned, per design D4.
      exemption: unsafeAllowMaskedPropertyQuery({
        aggregate: 'OAuthRefreshToken',
        properties: ['token'],
        reason:
          'RFC 6749 §6 refresh grant: the refresh-token row must be resolved by the exact presented token value; no other column identifies it.',
      }),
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
