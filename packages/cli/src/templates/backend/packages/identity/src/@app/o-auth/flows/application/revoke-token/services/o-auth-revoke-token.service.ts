import { OAuthDrizzleAccessTokenRepository } from '@app/o-auth/access-token/index.js';
import { OAuthFindApplicationService } from '@app/o-auth/application/index.js';
import { OAuthDrizzleRefreshTokenRepository } from '@app/o-auth/refresh-token/index.js';
import { oAuthAuthenticateApplication, oAuthHashRefreshToken } from '@app/o-auth/shared/index.js';
import type { QueryStatement } from '@aurorajs.dev/core-back';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import {
  ACCOUNT_CACHE_INVALIDATOR,
  HUB_SESSION_MANAGER,
  type IAccountCacheInvalidator,
  type IHubSessionManager,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type {
  OAuthRevokeTokenInput,
  OAuthRevokeTokenResponse,
} from '../../../domain/flows.types.js';

@Injectable()
export class OAuthRevokeTokenService {
  private readonly logger = new Logger(OAuthRevokeTokenService.name);

  constructor(
    private readonly findApplication: OAuthFindApplicationService,
    private readonly refreshTokenRepo: OAuthDrizzleRefreshTokenRepository,
    private readonly accessTokenRepo: OAuthDrizzleAccessTokenRepository,
    // Cross-BC port (authentication is the supplier; this o-auth flow is the consumer).
    // Provided app-wide by the @Global() BridgesModule — no module import needed here.
    @Inject(ACCOUNT_CACHE_INVALIDATOR)
    private readonly accountCacheInvalidator: IAccountCacheInvalidator,
    // Existing signer port: reused to verify an access JWT instead of re-parsing it here.
    @Inject(HUB_SESSION_MANAGER)
    private readonly hubSessionManager: IHubSessionManager,
  ) {}

  async main(payload: OAuthRevokeTokenInput): Promise<OAuthRevokeTokenResponse> {
    // 1. Authenticate the client by its declared method (RFC 7009 §2.1). invalid_client on
    // bad/unknown credentials or a method that does not match the declaration.
    const application = await oAuthAuthenticateApplication(this.findApplication, {
      clientId: payload.clientId,
      clientSecret: payload.clientSecret,
      clientAuthMethod: payload.clientAuthMethod,
    });

    // 2. An access token (RFC 7009 §2.1) is revoked by its `jti`. Refresh tokens are opaque, so a
    // value that verifies as an `at+jwt` is unambiguously an access token whatever the
    // `token_type_hint` says (RFC 7009 §2.1: the hint is advisory). This is the only way to kill an
    // impersonation token, which has no refresh token to be revoked through.
    const accessClaims = this.hubSessionManager.verifyAccessToken(payload.token);
    if (accessClaims) {
      // RFC 7009 §2.1: only the client the token was issued to may revoke it. A token of another
      // client is a silent no-op (§2.2: the response must not reveal it).
      if (accessClaims.clientId === application.code) {
        await this.revokeAccessToken(accessClaims.jti);
      }
      return { revoked: true };
    }

    // 3. Look up the refresh token by the digest of the presented value (only the digest is
    // stored). RFC 7009 §2.2 + RFC 6819 §5.3.4: unknown or already-revoked tokens are a
    // successful no-op — never reveal whether the token existed.
    const refreshRow = await this.refreshTokenRepo.find({
      queryStatement: {
        where: { tokenHash: { eq: oAuthHashRefreshToken(payload.token) } },
      } satisfies QueryStatement,
    });
    if (refreshRow && !refreshRow.isRevoked) {
      // The paired access row carries the issuing client and the accountId (needed to evict the
      // cached JWT account snapshot); the refresh row has neither. It is read before revoking.
      const accessRow = await this.accessTokenRepo.findById(refreshRow.accessTokenId);

      // Same binding the refresh grant applies (RFC 6749 §10.4): the issuing client must belong to
      // the authenticated application. The retention job purges access rows long before the
      // refresh row expires; with the row gone the binding cannot be checked, and the holder of
      // the refresh token plus valid client credentials may still revoke it.
      if (accessRow && !this.belongsToApplication(application, accessRow.clientId)) {
        return { revoked: true };
      }

      // Revoke the refresh token AND its paired access token: the guard reads the access row on
      // every request, so the access token stops working on the very next one. `revokeByIds` is
      // used because `updateById` throws when the access row was already purged.
      await this.refreshTokenRepo.updateById({ id: refreshRow.id, isRevoked: true });
      await this.accessTokenRepo.revokeByIds([refreshRow.accessTokenId]);

      // Evict the cached account so a revoked token's stale permissions snapshot stops being
      // effective immediately, instead of lingering until the 5-min cache TTL expires.
      if (accessRow?.accountId) {
        await this.invalidateAccountCache(accessRow.accountId);
      }
    }

    return { revoked: true };
  }

  private belongsToApplication(
    application: { clients?: Array<{ id?: string } | null> | null },
    clientId: string,
  ): boolean {
    return (application.clients ?? []).some((client) => client?.id === clientId);
  }

  /** Revokes the access row named by `jti`; unknown or already-revoked rows are a no-op. */
  private async revokeAccessToken(jti: string): Promise<void> {
    const row = await this.accessTokenRepo.findById(jti);
    if (!row || row.isRevoked) return;

    await this.accessTokenRepo.updateById({ id: row.id, isRevoked: true });
    if (row.accountId) {
      await this.invalidateAccountCache(row.accountId);
    }
  }

  /**
   * Best-effort cache eviction: a cache failure must NOT fail the revocation (RFC 7009 §2.2
   * requires a successful response). Log and continue so the security action still completes.
   */
  private async invalidateAccountCache(accountId: string): Promise<void> {
    try {
      await this.accountCacheInvalidator.invalidate(accountId);
    } catch (error) {
      this.logger.warn(
        `Failed to invalidate cached account ${accountId} after token revocation: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
