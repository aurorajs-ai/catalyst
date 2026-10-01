import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Cache } from 'cache-manager';
import type { Request } from 'express';
import { readFileSync } from 'node:fs';
import { ExtractJwt, type StrategyOptionsWithRequest } from 'passport-jwt';
import { InvalidTokenError } from '../../../domain/errors/index.js';
import {
  ACCESS_TOKEN_STATE_READER,
  ACCOUNT_LOADER,
  type AuthenticatedAccount,
  type IAccessTokenStateReader,
  type IAccountLoader,
  type IAuthenticationStrategy,
} from '../../../domain/ports/index.js';
import { resolveAuthenticationMode } from '../../../domain/resolve-authentication-mode.js';
import { ACCESS_TOKEN_TYP, TOKEN_ISSUER } from '../../../domain/token-format.js';
import { readBearerTokenTyp } from '../bearer-token-header.js';
import { buildJwtAccountCacheKey } from '../cache-key.js';

const DEFAULT_PUBLIC_KEY_PATH = './.keys/oauth-public.key';
const CACHE_TTL_MS = 300_000; // 5 min — mirrors AuroraHubConsumerAdapter

@Injectable()
export class LocalProviderAdapter implements IAuthenticationStrategy {
  private readonly publicKey: string;

  constructor(
    configService: ConfigService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    @Inject(ACCOUNT_LOADER) private readonly accountLoader: IAccountLoader,
    @Inject(ACCESS_TOKEN_STATE_READER)
    private readonly accessTokenStateReader: IAccessTokenStateReader,
  ) {
    const mode = resolveAuthenticationMode(configService.get<string>('OAUTH_STRATEGY'));

    if (mode !== 'local-provider') {
      // In none or aurora-hub mode: skip readFileSync. Local RSA key material is only
      // required for local-provider mode. In aurora-hub mode the hub owns the signing
      // key and this adapter's validate()/getPassportOptions() are never invoked
      // (the factory returns AuroraHubConsumerAdapter instead). In none mode the guard
      // short-circuits before passport runs. An empty key is safe in both dormant modes.
      this.publicKey = '';
      return;
    }

    const publicKeyPath = configService.get<string>(
      'OAUTH_PUBLIC_KEY_PATH',
      DEFAULT_PUBLIC_KEY_PATH,
    );
    // Fail-fast at construction: if the public key file is missing or unreadable,
    // boot crashes here rather than the first request.
    this.publicKey = readFileSync(publicKeyPath, 'utf-8');
  }

  getPassportOptions(): StrategyOptionsWithRequest {
    return {
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      passReqToCallback: true,
      secretOrKey: this.publicKey,
      algorithms: ['RS256'],
      issuer: TOKEN_ISSUER,
    };
  }

  async validate(req: Request, payload: Record<string, unknown>): Promise<AuthenticatedAccount> {
    // Header read after passport verified the signature, so `typ` is authenticated. Both token
    // kinds share one key: without this check a hub session cookie would pass as a bearer.
    if (readBearerTokenTyp(req) !== ACCESS_TOKEN_TYP) {
      throw new InvalidTokenError('The token is not an access token.');
    }

    const accountId = typeof payload.sub === 'string' ? payload.sub : null;
    const tokenId = typeof payload.jti === 'string' ? payload.jti : null;
    if (!accountId || !tokenId) {
      throw new InvalidTokenError('The token lacks the sub or jti claim.');
    }

    // Read on EVERY request and never cached: a signed token is only as valid as its row, so
    // revocation (logout, deactivation, password change) takes effect on the next request. The
    // account cache below holds account data only and never decides revocation.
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

    // Per-request claims. They are applied to a copy of the account and never to the cached one:
    // the cache entry is keyed by account id alone and shared by every token of that account
    // (cache purity, D3 of add-account-impersonation).
    const actor = payload.act;
    const actorId =
      typeof actor === 'object' &&
      actor !== null &&
      typeof (actor as { sub?: unknown }).sub === 'string'
        ? (actor as { sub: string }).sub
        : null;
    const audience = typeof payload.aud === 'string' ? payload.aud : null;

    const cacheKey = buildJwtAccountCacheKey(accountId);
    const cached = await this.cacheManager.get<AuthenticatedAccount>(cacheKey);
    if (cached) {
      this.assertActive(cached);
      // F5: ALWAYS return a copy, never the cached object by reference — a downstream mutation of
      // `req.user` would otherwise corrupt the entry every future request for this account reads.
      return { ...cached, impersonatedBy: actorId, audience };
    }

    const account = await this.accountLoader.loadById(accountId);
    if (!account) {
      throw new InvalidTokenError('The account of the access token no longer exists.');
    }
    this.assertActive(account);

    await this.cacheManager.set(cacheKey, account, CACHE_TTL_MS);

    return { ...account, impersonatedBy: actorId, audience };
  }

  private assertActive(account: AuthenticatedAccount): void {
    if (!account.isActive) {
      throw new InvalidTokenError('The account of the access token is inactive.');
    }
  }
}
