import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { ToolsFindKeyValueService } from '@app/tools/key-value/application/find/tools-find-key-value.service.js';
import { ToolsUpdateKeyValueByIdService } from '@app/tools/key-value/application/update/tools-update-key-value-by-id.service.js';
import { Crypt } from '@aurorajs.dev/core-back';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { Cache } from 'cache-manager';

/**
 * ToolsKeyValueConfigService
 *
 * Config API service for the `tools/key-value` aggregate.
 *
 * Responsibilities:
 *   - getKeyValue(key): cache-first read with isActive + per-type parse.
 *   - setKeyValue(key, value, type): serialized write, keeps cache coherent.
 *   - SECRET encrypt/decrypt: CENTRALIZED here via `Crypt.encryptWithAuroraPublicKey`
 *     / `Crypt.decryptWithAuroraPrivateKey` — conditioned on type === SECRET.
 *     No Crypt call lives outside this service.
 *
 * Cache strategy:
 *   Cache keys are prefixed `tools:kv:<key>`.
 *   On read: check cache → on miss go to DB → repopulate cache only when `isCached: true`.
 *   On write: persist → invalidate / repopulate cache when `isCached: true`.
 */
@Injectable()
export class ToolsKeyValueConfigService {
  static readonly CACHE_KEY_PREFIX = 'tools:kv:';

  constructor(
    private readonly findKeyValueService: ToolsFindKeyValueService,
    private readonly updateKeyValueByIdService: ToolsUpdateKeyValueByIdService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  // ─── Public API ────────────────────────────────────────────────────────────

  /**
   * Read a configuration value by key.
   *
   * 1. Check cache — return immediately on HIT.
   * 2. On miss, query DB.
   * 3. Honor isActive — inactive records are treated as absent (return null).
   * 4. Parse value according to type.
   * 5. If isCached, repopulate cache with the parsed value.
   */
  async getKeyValue(key: string): Promise<unknown> {
    const cacheKey = this.buildCacheKey(key);

    // 1 — Cache hit: return immediately without touching the DB.
    const cached = await this.cacheManager.get(cacheKey);
    if (cached !== null && cached !== undefined) {
      return cached;
    }

    // 2 — Cache miss: go to DB.
    // Aurora Query DSL leaf form is REQUIRED — a bare `{ key }` shorthand (Sequelize-style)
    // is rejected by QueryDslValidator's default-deny whitelist (F3 Drizzle cutover).
    const record = await this.findKeyValueService.main({
      where: { key: { eq: key } },
    });

    if (!record) {
      return null;
    }

    // 3 — Honor isActive.
    if (!record.isActive) {
      return null;
    }

    // 4 — Parse by type (centralised, throws on unknown type).
    const parsed = this.parseValueByType(record.value ?? null, record.type);

    // 5 — Repopulate cache only when the record is marked cacheable AND the type is NOT SECRET.
    //     SECRET values must never be written to cache — the decrypted plaintext must not leak
    //     outside this call's stack frame. Callers always receive the decrypted value in-memory;
    //     they must not be able to read it back from cache as plaintext on the next call.
    if (record.isCached && record.type !== ToolsKeyValueTypeEnum.SECRET) {
      await this.cacheManager.set(cacheKey, parsed);
    }

    return parsed;
  }

  /**
   * Write a configuration value by key.
   *
   * Finds the record, serializes the value (encrypting if SECRET), persists it,
   * then keeps the cache coherent when the record is cacheable.
   */
  async setKeyValue(key: string, value: unknown, type: ToolsKeyValueTypeEnum): Promise<void> {
    // Aurora Query DSL leaf form is REQUIRED — see the getKeyValue comment above.
    const record = await this.findKeyValueService.main({
      where: { key: { eq: key } },
    });

    if (!record) {
      return;
    }

    const serialized = this.serializeValueByType(value, type);

    await this.updateKeyValueByIdService.main(
      { id: record.id, value: serialized },
      undefined,
      undefined,
    );

    // Keep cache coherent: repopulate with the newly written (parsed) value.
    // SECRET is excluded — parseValueByType would decrypt the ciphertext and write
    // the plaintext secret to cache. Mirror the same guard applied in getKeyValue (task 9.1b).
    if (record.isCached && type !== ToolsKeyValueTypeEnum.SECRET) {
      const cacheKey = this.buildCacheKey(key);
      const reparsed = this.parseValueByType(serialized, type);
      await this.cacheManager.set(cacheKey, reparsed);
    }
  }

  /**
   * Invalidate the cache entry for `key`, regardless of whether it is currently
   * cached. Called by every write path that does not itself repopulate the
   * cache (update/delete) so the next `getKeyValue()` call falls through to
   * the DB and reads the current row. Deleting a non-existent cache entry is
   * a no-op, so this needs no `isCached` guard.
   */
  async invalidateCache(key: string): Promise<void> {
    await this.cacheManager.del(this.buildCacheKey(key));
  }

  // ─── Private helpers ───────────────────────────────────────────────────────

  private buildCacheKey(key: string): string {
    return `${ToolsKeyValueConfigService.CACHE_KEY_PREFIX}${key}`;
  }

  /**
   * Parse a raw text `value` into the proper JavaScript type based on `type`.
   *
   * Throws loudly for unrecognized types — no silent `undefined` (legacy bug fix).
   * SECRET values are decrypted centrally here via Crypt.
   */
  parseValueByType(value: string | null, type: ToolsKeyValueTypeEnum): unknown {
    if (value === null) return null;

    switch (type) {
      case ToolsKeyValueTypeEnum.BOOLEAN:
        return value === 'true';

      case ToolsKeyValueTypeEnum.NUMBER:
        return Number(value);

      case ToolsKeyValueTypeEnum.STRING:
        return value;

      case ToolsKeyValueTypeEnum.OBJECT:
      case ToolsKeyValueTypeEnum.ARRAY:
        return JSON.parse(value);

      case ToolsKeyValueTypeEnum.DATE:
      case ToolsKeyValueTypeEnum.TIMESTAMP:
        return new Date(value);

      case ToolsKeyValueTypeEnum.TIME:
        // TIME values are stored as HH:MM:SS strings — return as-is.
        return value;

      case ToolsKeyValueTypeEnum.SECRET:
        // Centralised decrypt — no Crypt call outside this service.
        return Crypt.decryptWithAuroraPrivateKey(value);

      default:
        throw new Error(
          `Unrecognized ToolsKeyValue type: "${type as string}". Expected one of: ${Object.values(ToolsKeyValueTypeEnum).join(', ')}.`,
        );
    }
  }

  /**
   * Serialize a JavaScript value into a text string for DB storage.
   *
   * SECRET values are encrypted centrally here via Crypt.
   */
  serializeValueByType(value: unknown, type: ToolsKeyValueTypeEnum): string {
    switch (type) {
      case ToolsKeyValueTypeEnum.OBJECT:
      case ToolsKeyValueTypeEnum.ARRAY:
        return JSON.stringify(value);

      case ToolsKeyValueTypeEnum.SECRET: {
        // Centralised encrypt — no Crypt call outside this service.
        const plaintext = this.assertPrimitiveValue(value, type);
        return Crypt.encryptWithAuroraPublicKey(plaintext);
      }

      default:
        return this.assertPrimitiveValue(value, type);
    }
  }

  /**
   * Every non-OBJECT/ARRAY type stores a string built directly from `value` — OBJECT/ARRAY
   * already go through `JSON.stringify` above. `value` is `unknown` (the config API accepts
   * anything), so a caller passing an object/array for e.g. SECRET or STRING would otherwise
   * silently persist "[object Object]" instead of failing at the call that got the type wrong.
   *
   * `null`/`undefined`/`bigint` are NOT rejected here: `String(value)` handles them the same
   * way the rest of this codebase's `String(value)` calls do ("null"/"undefined"/the decimal
   * digits), matching what this method returned before an object/array guard existed. Only a
   * non-null `object` (arrays included, a `Date` still accepted) or a `function`/`symbol` — the
   * cases that would otherwise silently serialize to "[object Object]", "[object Array]" or
   * similar — are rejected.
   */
  private assertPrimitiveValue(value: unknown, type: ToolsKeyValueTypeEnum): string {
    const isRejectedObject =
      typeof value === 'object' && value !== null && !(value instanceof Date);
    const isRejectedType = typeof value === 'function' || typeof value === 'symbol';

    if (isRejectedObject || isRejectedType) {
      const article = typeof value === 'object' ? 'an' : 'a';
      throw new Error(
        `Cannot serialize ${article} ${typeof value} value as ToolsKeyValue type "${type as string}": expected a string, number, boolean or Date.`,
      );
    }

    return String(value);
  }
}
