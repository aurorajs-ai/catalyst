import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import type { Cache } from 'cache-manager';
import { InvalidTokenError } from '../../domain/errors/index.js';
import {
  ACCESS_TOKEN_STATE_READER,
  ACCOUNT_LOADER,
  type AuthenticatedAccount,
  type IAccessTokenStateReader,
  type IAccountLoader,
} from '../../domain/ports/index.js';
import { buildJwtAccountCacheKey } from './cache-key.js';

const CACHE_TTL_MS = 300_000; // 5 min — mirrors AuroraHubConsumerAdapter

/**
 * The one liveness check of a signature-valid access token, shared by the HTTP strategy
 * (`LocalProviderAdapter`) and by every WebSocket handshake: a signed token is only as valid as its
 * `o_auth_access_token` row, and its account must exist and be active.
 */
@Injectable()
export class AccessTokenLivenessService {
  constructor(
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    @Inject(ACCOUNT_LOADER) private readonly accountLoader: IAccountLoader,
    @Inject(ACCESS_TOKEN_STATE_READER)
    private readonly accessTokenStateReader: IAccessTokenStateReader,
  ) {}

  /**
   * Resolves the undecorated account of a live token or throws `InvalidTokenError`. The returned
   * object may be the shared cache entry: callers copy it before attaching per-request data.
   */
  async assertLive(tokenId: string, accountId: string): Promise<AuthenticatedAccount> {
    // Read on EVERY call and never cached: revocation (logout, deactivation, password change)
    // takes effect on the next request. The account cache below holds account data only and never
    // decides revocation.
    const tokenState = await this.accessTokenStateReader.findById(tokenId);
    if (
      !tokenState ||
      tokenState.isRevoked ||
      tokenState.accountId !== accountId ||
      // A row that cannot prove it is unexpired is not live.
      !tokenState.expiresAt ||
      Date.parse(tokenState.expiresAt) <= Date.now()
    ) {
      throw new InvalidTokenError('The access token is revoked, expired or unknown.');
    }

    const cacheKey = buildJwtAccountCacheKey(accountId);
    const cached = await this.cacheManager.get<AuthenticatedAccount>(cacheKey);
    if (cached) {
      this.assertActive(cached);
      return cached;
    }

    const account = await this.accountLoader.loadById(accountId);
    if (!account) {
      throw new InvalidTokenError('The account of the access token no longer exists.');
    }
    this.assertActive(account);

    await this.cacheManager.set(cacheKey, account, CACHE_TTL_MS);

    return account;
  }

  private assertActive(account: AuthenticatedAccount): void {
    if (!account.isActive) {
      throw new InvalidTokenError('The account of the access token is inactive.');
    }
  }
}
