import { OAuthSequelizeAccessTokenRepository } from '@app/o-auth/access-token';
import { OAuthFindApplicationService } from '@app/o-auth/application';
import { OAuthSequelizeRefreshTokenRepository } from '@app/o-auth/refresh-token';
import { oAuthAuthenticateApplication } from '@app/o-auth/shared';
import {
  ACCOUNT_CACHE_INVALIDATOR,
  type IAccountCacheInvalidator,
} from '@aurora/modules/authentication/domain/ports';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { OAuthRevokeTokenInput, OAuthRevokeTokenResponse } from '../../../domain/flows.types';

@Injectable()
export class OAuthRevokeTokenService {
  private readonly logger = new Logger(OAuthRevokeTokenService.name);

  constructor(
    private readonly findApplication: OAuthFindApplicationService,
    private readonly refreshTokenRepo: OAuthSequelizeRefreshTokenRepository,
    private readonly accessTokenRepo: OAuthSequelizeAccessTokenRepository,
    // Cross-BC port (authentication is the supplier; this o-auth flow is the consumer).
    // Provided app-wide by the @Global() BridgesModule — no module import needed here.
    @Inject(ACCOUNT_CACHE_INVALIDATOR)
    private readonly accountCacheInvalidator: IAccountCacheInvalidator,
  ) {}

  async main(payload: OAuthRevokeTokenInput): Promise<OAuthRevokeTokenResponse> {
    // 1. Authenticate the client (RFC 7009 §2.1). invalid_client on bad/unknown credentials.
    await oAuthAuthenticateApplication(this.findApplication, {
      clientId: payload.clientId,
      clientSecret: payload.clientSecret,
    });

    // 2. Look up the refresh token. RFC 7009 §2.2 + RFC 6819 §5.3.4: unknown or already-revoked
    // tokens are a successful no-op — never reveal whether the token existed.
    const refreshRow = await this.refreshTokenRepo.repository.findOne({
      where: { token: payload.token },
    });
    if (refreshRow && !refreshRow.isRevoked) {
      // The accountId — needed to evict the cached JWT account snapshot — lives on the paired
      // access token, not on the refresh token. Read it before applying the revocation.
      const accountId = await this.findAccountId(refreshRow.accessTokenId);

      // Revoke the refresh token AND its paired access token (mirror the rotation in
      // o-auth-create-token-refresh.service.ts). The access flag is audit/consistency only —
      // access JWTs are validated statelessly and are NOT checked against isRevoked.
      await this.refreshTokenRepo.repository.update(
        { isRevoked: true },
        { where: { id: refreshRow.id } },
      );
      await this.accessTokenRepo.repository.update(
        { isRevoked: true },
        { where: { id: refreshRow.accessTokenId } },
      );

      // Evict the cached account so a revoked token's stale permissions snapshot stops being
      // effective immediately, instead of lingering until the 5-min cache TTL expires.
      if (accountId) {
        await this.invalidateAccountCache(accountId);
      }
    }

    return { revoked: true };
  }

  /** Resolve the owning accountId from the paired access token. Null when absent. */
  private async findAccountId(accessTokenId: string): Promise<string | null> {
    const accessRow = await this.accessTokenRepo.repository.findOne({
      where: { id: accessTokenId },
    });
    return accessRow?.accountId ?? null;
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
