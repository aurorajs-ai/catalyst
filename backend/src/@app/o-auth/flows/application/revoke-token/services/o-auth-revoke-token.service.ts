import { OAuthDrizzleAccessTokenRepository } from '@app/o-auth/access-token/index.js';
import { OAuthFindApplicationService } from '@app/o-auth/application/index.js';
import { OAuthDrizzleRefreshTokenRepository } from '@app/o-auth/refresh-token/index.js';
import { oAuthAuthenticateApplication } from '@app/o-auth/shared/index.js';
import { unsafeAllowMaskedPropertyQuery, type QueryStatement } from '@aurorajs.dev/core-back';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import {
  ACCOUNT_CACHE_INVALIDATOR,
  type IAccountCacheInvalidator,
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
  ) {}

  async main(payload: OAuthRevokeTokenInput): Promise<OAuthRevokeTokenResponse> {
    // 1. Authenticate the client (RFC 7009 §2.1). invalid_client on bad/unknown credentials.
    await oAuthAuthenticateApplication(this.findApplication, {
      clientId: payload.clientId,
      clientSecret: payload.clientSecret,
    });

    // 2. Look up the refresh token. RFC 7009 §2.2 + RFC 6819 §5.3.4: unknown or already-revoked
    // tokens are a successful no-op — never reveal whether the token existed.
    const refreshRow = await this.refreshTokenRepo.find({
      queryStatement: { where: { token: { eq: payload.token } } } satisfies QueryStatement,
      // masked-property-query-guard: `token` is `type: 'secret'` on OAuthRefreshToken. RFC 7009
      // §2.1 requires resolving the row by the EXACT presented token — there is no other column
      // to look it up by — so this lookup is exempted, named and reasoned, per design D4.
      exemption: unsafeAllowMaskedPropertyQuery({
        aggregate: 'OAuthRefreshToken',
        properties: ['token'],
        reason:
          'RFC 7009 §2.1 token revocation: the refresh-token row must be resolved by the exact presented token value; no other column identifies it.',
      }),
    });
    if (refreshRow && !refreshRow.isRevoked) {
      // The accountId — needed to evict the cached JWT account snapshot — lives on the paired
      // access token, not on the refresh token. Read it before applying the revocation.
      const accountId = await this.findAccountId(refreshRow.accessTokenId);

      // Revoke the refresh token AND its paired access token (mirror the rotation in
      // o-auth-create-token-refresh.service.ts). The access flag is audit/consistency only —
      // access JWTs are validated statelessly and are NOT checked against isRevoked.
      await this.refreshTokenRepo.updateById({ id: refreshRow.id, isRevoked: true });
      await this.accessTokenRepo.updateById({ id: refreshRow.accessTokenId, isRevoked: true });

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
    const accessRow = await this.accessTokenRepo.find({
      queryStatement: { where: { id: { eq: accessTokenId } } } satisfies QueryStatement,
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
