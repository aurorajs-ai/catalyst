import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import type { Cache } from 'cache-manager';
import type { IAccountCacheInvalidator } from '../../domain/ports/index.js';
import { buildJwtAccountCacheKey } from './cache-key.js';

/**
 * Adapter: AuthenticationCacheInvalidatorAdapter
 *
 * Implements IAccountCacheInvalidator by deleting the `jwt-account:<accountId>`
 * entry from the shared CacheManager. Registered in AuthenticationModule (zero-leak
 * variant) and exported as the concrete class; BridgesModule wires the port token
 * to this instance via `useExisting`.
 *
 * The `CACHE_MANAGER` token is provided globally by `SharedModule`'s
 * `CacheModule.register({ isGlobal: true })` — no extra import needed here.
 *
 * See: `@aurora/modules/authentication/domain/ports/account-cache-invalidator.port.ts`
 * See: `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` — zero-leak variant.
 */
@Injectable()
export class AuthenticationCacheInvalidatorAdapter implements IAccountCacheInvalidator {
  constructor(@Inject(CACHE_MANAGER) private readonly cacheManager: Cache) {}

  async invalidate(accountId: string): Promise<void> {
    await this.cacheManager.del(buildJwtAccountCacheKey(accountId));
  }
}
