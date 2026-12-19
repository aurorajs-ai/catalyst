import { OAuthClientGrantTypeEnum, OAuthCredentialGrantTypeEnum } from '@api/graphql.js';
import {
  OAuthCreateAccessTokenService,
  OAuthDrizzleAccessTokenRepository,
} from '@app/o-auth/access-token/index.js';
import { OAuthFindApplicationService } from '@app/o-auth/application/index.js';
import { OAuthDrizzleAuthorizationCodeRepository } from '@app/o-auth/authorization-code/index.js';
import { OAuthCreateCredentialService } from '@app/o-auth/credential/index.js';
import {
  OAuthCreateRefreshTokenService,
  OAuthDrizzleRefreshTokenRepository,
} from '@app/o-auth/refresh-token/index.js';
import { oAuthHashRefreshToken, oAuthResolveApplicationClient } from '@app/o-auth/shared/index.js';
import type { QueryStatement } from '@aurorajs.dev/core-back';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import {
  ACCOUNT_LOADER,
  type IAccountLoader,
  type IJwtSigner,
  JWT_SIGNER,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  InvalidGrantError,
  InvalidRequestError,
  InvalidTargetError,
} from '../../../domain/errors/index.js';
import type {
  OAuthCreateTokenAuthorizationCodeInput,
  OAuthCreateTokenResponse,
} from '../../../domain/flows.types.js';
import { oAuthSetGrantAccountIdentity } from '../../../domain/o-auth-set-grant-account-identity.js';
import { oAuthVerifyPkceS256 } from '../../../shared/pkce/o-auth-verify-pkce-s256.js';

/**
 * Authorization Code grant exchange service (RFC 6749 §4.1.3 + RFC 7636 PKCE).
 *
 * Sibling of `OAuthCreateTokenRefreshService`. Validates and consumes an authorization
 * code, verifies PKCE S256, loads the bound account, and issues tokens.
 *
 * Business invariants enforced (Design decisions D3, D4, D5), in this order:
 *   - Code must exist (invalid_grant).
 *   - clientId bound to the code must match the authenticated client (invalid_grant).
 *   - redirect_uri must exactly match the value stored at authorize time (invalid_grant).
 *   - PKCE S256: BASE64URL(SHA256(code_verifier)) must equal code_challenge (invalid_grant).
 *   - A code already used, presented with those three proofs, is a replay (RFC 6749 §4.1.2): every
 *     refresh token born from its exchange and their access tokens are revoked, then invalid_grant.
 *     This precedes the expiry check because a code lives 60 s and a replay usually arrives later.
 *   - Code must not be expired (invalid_grant).
 *   - resource (RFC 8707), when presented, must equal the code's resource (invalid_target, code not consumed);
 *     a resource-bound code yields a token whose `aud` is that resource.
 *   - Atomic single-use: conditional UPDATE WHERE is_used = false; 0 rows → invalid_grant, with NO
 *     revocation (it is indistinguishable from two browser tabs racing).
 *
 * Every refresh token issued here carries `authorizationCodeId`, the key the revocation above uses.
 *
 * Token response follows RFC 6749 §5.1:
 *   { access_token, token_type: 'Bearer', expires_in, refresh_token }
 *
 * @rule BR-OAUTH-AUTHCODE-003 — exact clientId and redirect_uri binding at exchange; the resource binding extends it.
 * @rule BR-OAUTH-AUTHCODE-009 — replaying a used code revokes the tokens its first exchange issued.
 */
@Injectable()
export class OAuthCreateTokenAuthorizationCodeService {
  constructor(
    @Inject(JWT_SIGNER)
    private readonly jwtSigner: IJwtSigner,
    @Inject(ACCOUNT_LOADER)
    private readonly accountLoader: IAccountLoader,
    private readonly findApplication: OAuthFindApplicationService,
    private readonly authCodeRepo: OAuthDrizzleAuthorizationCodeRepository,
    private readonly refreshTokenRepo: OAuthDrizzleRefreshTokenRepository,
    private readonly accessTokenRepo: OAuthDrizzleAccessTokenRepository,
    private readonly createAccessToken: OAuthCreateAccessTokenService,
    private readonly createRefreshToken: OAuthCreateRefreshTokenService,
    private readonly createCredential: OAuthCreateCredentialService,
  ) {}

  async main(payload: OAuthCreateTokenAuthorizationCodeInput): Promise<OAuthCreateTokenResponse> {
    // 1. Authenticate the application (client_id = OAuthApplication.code, by its declared
    // method) and resolve the technical OAuthClient for the AUTHORIZATION_CODE grant.
    // Raises invalid_client / unauthorized_client per RFC 6749 §5.2.
    const client = await oAuthResolveApplicationClient(this.findApplication, {
      clientId: payload.clientId,
      clientSecret: payload.clientSecret,
      clientAuthMethod: payload.clientAuthMethod,
      grantType: OAuthClientGrantTypeEnum.AUTHORIZATION_CODE,
    });

    // 2. Look up the authorization code by its code string value. A missing code → invalid_grant.
    const authCode = await this.authCodeRepo.find({
      queryStatement: { where: { code: { eq: payload.code } } } satisfies QueryStatement,
    });

    if (!authCode) throw new InvalidGrantError();

    // 3. Validate binding: clientId + redirect_uri must exactly match (D5). A failure here revokes
    // NOTHING, even for a used code: whoever holds only the code, without the verifier or the client
    // binding, must not be able to kill the legitimate session.
    if (authCode.clientId !== client.id) throw new InvalidGrantError();
    if (authCode.redirectUri !== payload.redirectUri) throw new InvalidGrantError();

    // 4. Verify PKCE S256. RFC 7636 §4.6 requires `invalid_grant` at the token endpoint
    // for a verifier mismatch. The helper throws `InvalidRequestError` on any failure;
    // we catch and rethrow as `InvalidGrantError` so the response is RFC-compliant.
    // `invalid_request` from the helper is intentional (method != S256 or empty inputs
    // are also verifier problems at exchange time); all PKCE failures here are `invalid_grant`.
    // Same rule as step 3: a failed proof revokes nothing.
    try {
      oAuthVerifyPkceS256({
        codeVerifier: payload.codeVerifier,
        codeChallenge: authCode.codeChallenge,
        codeChallengeMethod: authCode.codeChallengeMethod,
      });
    } catch (error) {
      if (error instanceof InvalidRequestError) {
        throw new InvalidGrantError();
      }
      throw error;
    }

    // 5. Replay (RFC 6749 §4.1.2): the code was already exchanged and the presenter holds every
    // proof, so the first exchange may have been intercepted. Revoke every refresh token born from
    // it and their access tokens. Before the expiry check on purpose: a code lives 60 s and a
    // replay usually arrives later. Only rows already inserted are revoked: a pair that the first
    // exchange or a rotation is still issuing at this instant survives (accepted limit).
    if (authCode.isUsed) {
      const accessTokenIds = await this.refreshTokenRepo.revokeByAuthorizationCode(authCode.id);
      await this.accessTokenRepo.revokeByIds(accessTokenIds);
      throw new InvalidGrantError();
    }

    // 6. Validate expiry.
    const expiresAt = new Date(authCode.expiresAt);
    if (expiresAt < new Date()) throw new InvalidGrantError();

    // 6b. RFC 8707: a resource presented at exchange must be the one the code was bound to.
    // Refused BEFORE the code is consumed, so a client that asked for the wrong resource can retry.
    if (payload.resource !== undefined && payload.resource !== (authCode.resource ?? undefined)) {
      throw new InvalidTargetError();
    }

    // 7. Atomic single-use mark: UPDATE WHERE is_used = false; 0 rows affected → lost the race (D4).
    // Revokes nothing: a loser is indistinguishable from two browser tabs exchanging at once.
    const consumed = await this.authCodeRepo.consumeCode(authCode.id);
    if (!consumed) throw new InvalidGrantError();

    // Code, client binding, PKCE and the single-use consume are validated: the code's owner is the
    // actor of the dPermissions refresh the load below may write.
    oAuthSetGrantAccountIdentity(authCode.accountId);

    // 8. Load the account from IAM via the cross-BC ACCOUNT_LOADER port.
    // Also refreshes dPermissions and dTenants from the account's current roles/tenant
    // assignment (opt-in recompute paths on the IAccountLoader port). Fail-soft: the loader
    // never throws on a refresh failure — it returns the stored snapshot and logs the error.
    const account = await this.accountLoader.loadById(authCode.accountId, {
      refreshPermissions: true,
      refreshTenants: true,
    });
    // An account deactivated after the code was issued must not get tokens.
    if (!account || !account.isActive) throw new InvalidGrantError();

    // 9. Sign the access JWT + opaque refresh token. The access row id is generated first because
    // it is the JWT `jti`: the guard resolves the row from it on every request.
    const accessTokenId = randomUUID();
    const refreshTokenId = randomUUID();

    const access = await this.jwtSigner.signAccess({
      sub: account.id,
      jti: accessTokenId,
      clientId: payload.clientId,
      audience: authCode.resource ?? undefined,
    });
    const refresh = await this.jwtSigner.signRefresh();

    // 10. Persist all three rows (access token, refresh token, credential audit row).
    //
    // INTENTIONAL TRADE-OFF — fail-closed single-use with non-transactional writes:
    // The code is consumed atomically in step 7 (consumeCode conditional UPDATE). The
    // three persistence writes below are sequential and NOT wrapped in a transaction,
    // mirroring the refresh-token sibling. Consequence: if a transient
    // failure occurs after consumeCode but before all three rows are persisted, the
    // code is burned and the user must restart the Authorization Code flow. This is the
    // deliberately chosen fail-closed posture — a burned code is preferable to a
    // retryable code that could be replayed or race-exploited.
    //
    // A possible follow-up: thread a DB transaction through the sub-services so that
    // consumeCode + the three inserts are atomic. Deferred for consistency with the
    // the refresh grant; revisit when that sibling is transactionalized.
    //
    // Orphaned rows (e.g. access token with no credential) are cleaned by the retention job.
    // Neither token value is stored (the refresh token only as a digest), and the refresh row
    // carries the code id that identifies its rotation chain.
    await this.createAccessToken.main({
      id: accessTokenId,
      clientId: client.id,
      accountId: account.id,
      audience: authCode.resource ?? null,
      isRevoked: false,
      expiresAt: access.expiresAt,
    });

    await this.createRefreshToken.main({
      id: refreshTokenId,
      accessTokenId,
      tokenHash: oAuthHashRefreshToken(refresh.token),
      authorizationCodeId: authCode.id,
      isRevoked: false,
      expiresAt: refresh.expiresAt,
    });

    await this.createCredential.main({
      id: randomUUID(),
      grantType: OAuthCredentialGrantTypeEnum.AUTHORIZATION_CODE,
      accountId: account.id,
      accessTokenId,
      refreshTokenId,
      ipAddress: truncate(payload.ipAddress, 45),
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
