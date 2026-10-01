import { ToolsKeyValue, ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { ToolsFindKeyValueService } from '@app/tools/key-value/application/find/tools-find-key-value.service.js';
import { ToolsUpdateKeyValueByIdService } from '@app/tools/key-value/application/update/tools-update-key-value-by-id.service.js';
import { QueryDslValidator } from '@aurorajs.dev/core-back';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { ToolsKeyValueConfigService } from './tools-key-value-config.service.js';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const buildFakeKeyValue = (overrides: Partial<ToolsKeyValue> = {}): ToolsKeyValue => ({
  id: 'kv-0000-0000-0000-000000000001',
  rowId: 1,
  key: 'app.feature.enabled',
  type: ToolsKeyValueTypeEnum.BOOLEAN,
  value: 'true',
  isCached: true,
  isActive: true,
  description: null,
  createdAt: null,
  updatedAt: null,
  deletedAt: null,
  ...overrides,
});

// ─── Suite ───────────────────────────────────────────────────────────────────

describe('ToolsKeyValueConfigService', () => {
  let service: ToolsKeyValueConfigService;
  let findKeyValueService: { main: Mock };
  let updateKeyValueByIdService: { main: Mock };
  let cacheManager: { get: Mock; set: Mock; del: Mock };

  beforeEach(async () => {
    findKeyValueService = { main: vi.fn() };
    updateKeyValueByIdService = { main: vi.fn() };
    cacheManager = { get: vi.fn(), set: vi.fn(), del: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ToolsKeyValueConfigService,
        { provide: ToolsFindKeyValueService, useValue: findKeyValueService },
        { provide: ToolsUpdateKeyValueByIdService, useValue: updateKeyValueByIdService },
        { provide: CACHE_MANAGER, useValue: cacheManager },
      ],
    }).compile();

    service = module.get(ToolsKeyValueConfigService);
  });

  // ─── 3.1 / 3.2: Parse by type ────────────────────────────────────────────

  describe('parseValueByType (via getKeyValue)', () => {
    it('BOOLEAN: returns boolean true when value is "true"', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.BOOLEAN, value: 'true', isCached: false }),
      );
      const result = await service.getKeyValue('app.feature.enabled');
      expect(result).toBe(true);
    });

    it('BOOLEAN: returns boolean false when value is "false"', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.BOOLEAN, value: 'false', isCached: false }),
      );
      expect(await service.getKeyValue('app.feature.enabled')).toBe(false);
    });

    it('NUMBER: returns numeric value when type is NUMBER', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.NUMBER, value: '42', isCached: false }),
      );
      const result = await service.getKeyValue('app.retry.count');
      expect(result).toBe(42);
      expect(typeof result).toBe('number');
    });

    it('STRING: returns raw string when type is STRING', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({
          type: ToolsKeyValueTypeEnum.STRING,
          value: 'hello world',
          isCached: false,
        }),
      );
      expect(await service.getKeyValue('app.greeting')).toBe('hello world');
    });

    it('OBJECT: returns parsed object when type is OBJECT', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({
          type: ToolsKeyValueTypeEnum.OBJECT,
          value: '{"foo":"bar"}',
          isCached: false,
        }),
      );
      expect(await service.getKeyValue('app.config')).toEqual({ foo: 'bar' });
    });

    it('ARRAY: returns parsed array when type is ARRAY', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({
          type: ToolsKeyValueTypeEnum.ARRAY,
          value: '[1,2,3]',
          isCached: false,
        }),
      );
      expect(await service.getKeyValue('app.items')).toEqual([1, 2, 3]);
    });

    it('DATE: returns a Date object for type DATE — never undefined (legacy bug fix)', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({
          type: ToolsKeyValueTypeEnum.DATE,
          value: '2026-01-15',
          isCached: false,
        }),
      );
      const result = await service.getKeyValue('app.start.date');
      expect(result).not.toBeUndefined();
      expect(result).toBeInstanceOf(Date);
    });

    it('TIME: returns a string temporal for type TIME — never undefined (legacy bug fix)', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({
          type: ToolsKeyValueTypeEnum.TIME,
          value: '14:30:00',
          isCached: false,
        }),
      );
      const result = await service.getKeyValue('app.open.time');
      expect(result).not.toBeUndefined();
      expect(result).toBe('14:30:00');
    });

    it('TIMESTAMP: returns a Date object for type TIMESTAMP — never undefined (legacy bug fix)', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({
          type: ToolsKeyValueTypeEnum.TIMESTAMP,
          value: '2026-01-15T14:30:00.000Z',
          isCached: false,
        }),
      );
      const result = await service.getKeyValue('app.created.at');
      expect(result).not.toBeUndefined();
      expect(result).toBeInstanceOf(Date);
    });

    it('throws a loud error for an unrecognized type (not silent undefined)', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({
          type: 'UNKNOWN_TYPE' as ToolsKeyValueTypeEnum,
          value: 'something',
          isCached: false,
        }),
      );
      await expect(service.getKeyValue('app.unknown')).rejects.toThrow(
        /Unrecognized ToolsKeyValue type/,
      );
    });
  });

  // ─── 3.3 / 3.4: Cache-first logic ────────────────────────────────────────

  describe('getKeyValue — cache-first', () => {
    it('returns value from cache on cache HIT without calling the DB', async () => {
      cacheManager.get.mockResolvedValue(true);

      const result = await service.getKeyValue('app.feature.enabled');

      expect(result).toBe(true);
      expect(findKeyValueService.main).not.toHaveBeenCalled();
    });

    it('on cache MISS with isCached=true: calls DB, repopulates cache, returns parsed value', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.BOOLEAN, value: 'true', isCached: true }),
      );

      const result = await service.getKeyValue('app.feature.enabled');

      expect(findKeyValueService.main).toHaveBeenCalledTimes(1);
      expect(findKeyValueService.main).toHaveBeenCalledWith(
        expect.objectContaining({ where: { key: { eq: 'app.feature.enabled' } } }),
      );
      expect(cacheManager.set).toHaveBeenCalledWith(
        'tools:kv:app.feature.enabled',
        expect.anything(),
      );
      expect(result).toBe(true);
    });

    it('on cache MISS with isCached=false: calls DB but does NOT repopulate cache', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.NUMBER, value: '99', isCached: false }),
      );

      const result = await service.getKeyValue('app.temp.value');

      expect(findKeyValueService.main).toHaveBeenCalledTimes(1);
      expect(cacheManager.set).not.toHaveBeenCalled();
      expect(result).toBe(99);
    });
  });

  // ─── 3.5 / 3.6: isActive check ───────────────────────────────────────────

  describe('getKeyValue — isActive', () => {
    it('returns null when the record has isActive=false (treated as absent)', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ isActive: false, isCached: false }),
      );

      const result = await service.getKeyValue('app.deprecated.flag');

      expect(result).toBeNull();
    });

    it('returns the value when the record has isActive=true', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({
          isActive: true,
          type: ToolsKeyValueTypeEnum.STRING,
          value: 'active',
          isCached: false,
        }),
      );

      const result = await service.getKeyValue('app.active.setting');

      expect(result).toBe('active');
    });
  });

  // ─── Security: SECRET must never be written to cache ─────────────────────

  describe('getKeyValue — SECRET never cached (LOW security fix)', () => {
    it('does NOT write decrypted SECRET to cache even when isCached=true', async () => {
      // Arrange: SECRET record marked as cacheable — must still be excluded from cache write.
      const { Crypt } =
        await vi.importActual<typeof import('@aurorajs.dev/core-back')>('@aurorajs.dev/core-back');
      const decryptSpy = vi
        .spyOn(Crypt, 'decryptWithAuroraPrivateKey')
        .mockReturnValue('decrypted-secret');

      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({
          type: ToolsKeyValueTypeEnum.SECRET,
          value: 'encrypted-payload',
          isCached: true, // would normally trigger a cache write — must be suppressed for SECRET
        }),
      );

      await service.getKeyValue('app.secret.key');

      // The decrypted plaintext must NOT reach the cache.
      expect(cacheManager.set).not.toHaveBeenCalled();

      decryptSpy.mockRestore();
    });
  });

  // ─── 3.7 / 3.8: SECRET encrypt/decrypt ───────────────────────────────────

  describe('getKeyValue — SECRET decrypt', () => {
    it('decrypts SECRET value when reading (returns decrypted string, not raw ciphertext)', async () => {
      const { Crypt } =
        await vi.importActual<typeof import('@aurorajs.dev/core-back')>('@aurorajs.dev/core-back');
      const decryptSpy = vi
        .spyOn(Crypt, 'decryptWithAuroraPrivateKey')
        .mockReturnValue('decrypted-secret');

      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({
          type: ToolsKeyValueTypeEnum.SECRET,
          value: 'encrypted-payload',
          isCached: false,
        }),
      );

      const result = await service.getKeyValue('app.secret.key');

      expect(decryptSpy).toHaveBeenCalledWith('encrypted-payload');
      expect(result).toBe('decrypted-secret');

      decryptSpy.mockRestore();
    });
  });

  describe('setKeyValue — SECRET encrypt on write', () => {
    it('encrypts value via Crypt.encryptWithAuroraPublicKey when type is SECRET', async () => {
      const { Crypt } =
        await vi.importActual<typeof import('@aurorajs.dev/core-back')>('@aurorajs.dev/core-back');
      const encryptSpy = vi
        .spyOn(Crypt, 'encryptWithAuroraPublicKey')
        .mockReturnValue('encrypted-ciphertext');

      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.SECRET, isCached: false }),
      );
      updateKeyValueByIdService.main.mockResolvedValue(undefined);

      await service.setKeyValue('app.secret.key', 'plaintext-secret', ToolsKeyValueTypeEnum.SECRET);

      expect(encryptSpy).toHaveBeenCalledWith('plaintext-secret');
      expect(updateKeyValueByIdService.main).toHaveBeenCalledWith(
        expect.objectContaining({ value: 'encrypted-ciphertext' }),
        undefined,
        undefined,
      );

      encryptSpy.mockRestore();
    });
  });

  // ─── 3.9 / 3.10: setKeyValue ─────────────────────────────────────────────

  describe('setKeyValue', () => {
    it('persists serialized value for non-SECRET types', async () => {
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.BOOLEAN, isCached: false }),
      );
      updateKeyValueByIdService.main.mockResolvedValue(undefined);

      await service.setKeyValue('app.feature.enabled', true, ToolsKeyValueTypeEnum.BOOLEAN);

      expect(updateKeyValueByIdService.main).toHaveBeenCalledWith(
        expect.objectContaining({ value: 'true' }),
        undefined,
        undefined,
      );
    });

    it('rejects a non-primitive value for a non-OBJECT/ARRAY type instead of storing "[object Object]"', async () => {
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.STRING, isCached: false }),
      );

      await expect(
        service.setKeyValue('app.malformed', { nested: true }, ToolsKeyValueTypeEnum.STRING),
      ).rejects.toThrow(/Cannot serialize/);
      expect(updateKeyValueByIdService.main).not.toHaveBeenCalled();
    });

    it('serializes null as the string "null" (matches origin/main behaviour)', async () => {
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.STRING, isCached: false }),
      );
      updateKeyValueByIdService.main.mockResolvedValue(undefined);

      await service.setKeyValue('app.nullable', null, ToolsKeyValueTypeEnum.STRING);

      expect(updateKeyValueByIdService.main).toHaveBeenCalledWith(
        expect.objectContaining({ value: 'null' }),
        undefined,
        undefined,
      );
    });

    it('serializes undefined as the string "undefined" (matches origin/main behaviour)', async () => {
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.STRING, isCached: false }),
      );
      updateKeyValueByIdService.main.mockResolvedValue(undefined);

      await service.setKeyValue('app.undef', undefined, ToolsKeyValueTypeEnum.STRING);

      expect(updateKeyValueByIdService.main).toHaveBeenCalledWith(
        expect.objectContaining({ value: 'undefined' }),
        undefined,
        undefined,
      );
    });

    it('persists JSON string for OBJECT type', async () => {
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.OBJECT, isCached: false }),
      );
      updateKeyValueByIdService.main.mockResolvedValue(undefined);

      await service.setKeyValue('app.config', { foo: 'bar' }, ToolsKeyValueTypeEnum.OBJECT);

      expect(updateKeyValueByIdService.main).toHaveBeenCalledWith(
        expect.objectContaining({ value: JSON.stringify({ foo: 'bar' }) }),
        undefined,
        undefined,
      );
    });

    it('updates cache after write when record is cacheable (isCached=true)', async () => {
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.BOOLEAN, isCached: true }),
      );
      updateKeyValueByIdService.main.mockResolvedValue(undefined);

      await service.setKeyValue('app.feature.enabled', false, ToolsKeyValueTypeEnum.BOOLEAN);

      expect(cacheManager.set).toHaveBeenCalledWith(
        'tools:kv:app.feature.enabled',
        expect.anything(),
      );
    });

    it('does NOT update cache after write when record is not cacheable (isCached=false)', async () => {
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.BOOLEAN, isCached: false }),
      );
      updateKeyValueByIdService.main.mockResolvedValue(undefined);

      await service.setKeyValue('app.temp.value', false, ToolsKeyValueTypeEnum.BOOLEAN);

      expect(cacheManager.set).not.toHaveBeenCalled();
    });

    it('does NOT write to cache after SECRET write even when isCached=true (mirrored write-path guard)', async () => {
      // Arrange: SECRET record marked as cacheable — the write path must suppress cache
      // repopulation just like the read path (task 9.1b). Without the guard,
      // setKeyValue calls parseValueByType(ciphertext, SECRET) which DECRYPTS and then
      // writes the plaintext secret to cache.
      const { Crypt } =
        await vi.importActual<typeof import('@aurorajs.dev/core-back')>('@aurorajs.dev/core-back');
      const encryptSpy = vi
        .spyOn(Crypt, 'encryptWithAuroraPublicKey')
        .mockReturnValue('encrypted-ciphertext');

      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.SECRET, isCached: true }),
      );
      updateKeyValueByIdService.main.mockResolvedValue(undefined);

      await service.setKeyValue('app.secret.key', 'plaintext-secret', ToolsKeyValueTypeEnum.SECRET);

      // Persist must happen (not the concern here).
      expect(updateKeyValueByIdService.main).toHaveBeenCalledTimes(1);
      // Cache must NOT be written — decrypted plaintext must not leak into cache.
      expect(cacheManager.set).not.toHaveBeenCalled();

      encryptSpy.mockRestore();
    });

    it('uses query by key to find the record to update', async () => {
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ type: ToolsKeyValueTypeEnum.NUMBER, isCached: false }),
      );
      updateKeyValueByIdService.main.mockResolvedValue(undefined);

      await service.setKeyValue('app.retry.count', 5, ToolsKeyValueTypeEnum.NUMBER);

      expect(findKeyValueService.main).toHaveBeenCalledWith(
        expect.objectContaining({ where: { key: { eq: 'app.retry.count' } } }),
      );
    });
  });

  // ─── ITEM 1 (F3 security review, S1 MEDIUM): Aurora Query DSL leaf shape ──
  //
  // QueryDslValidator.validate() default-denies a bare Sequelize-style
  // shorthand `{ key: 'x' }` — every comparison must be an operator object
  // (`{ eq: 'x' }`). Because findKeyValueService is mocked above, that runtime
  // failure is invisible to the tests unless the exact `where` shape emitted
  // by the service is fed through the REAL validator here.
  describe('F3 cutover — Aurora Query DSL where shape (ITEM 1)', () => {
    it('getKeyValue builds a where clause the real QueryDslValidator accepts', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(null);

      await service.getKeyValue('app.feature.enabled');

      const [calledWith] = findKeyValueService.main.mock.calls[0];
      expect(() => QueryDslValidator.validate(calledWith)).not.toThrow();
    });

    it('setKeyValue builds a where clause the real QueryDslValidator accepts', async () => {
      findKeyValueService.main.mockResolvedValue(null);

      await service.setKeyValue('app.feature.enabled', true, ToolsKeyValueTypeEnum.BOOLEAN);

      const [calledWith] = findKeyValueService.main.mock.calls[0];
      expect(() => QueryDslValidator.validate(calledWith)).not.toThrow();
    });
  });

  // ─── Cache key format ─────────────────────────────────────────────────────

  describe('cache key format', () => {
    it('uses "tools:kv:<key>" as cache key prefix', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(
        buildFakeKeyValue({ key: 'my.custom.key', isCached: false }),
      );

      await service.getKeyValue('my.custom.key');

      expect(cacheManager.get).toHaveBeenCalledWith('tools:kv:my.custom.key');
    });
  });

  // ─── invalidateCache (T-207) ──────────────────────────────────────────────

  describe('invalidateCache', () => {
    it('deletes the "tools:kv:<key>" cache entry for the given key', async () => {
      await service.invalidateCache('app.feature.enabled');

      expect(cacheManager.del).toHaveBeenCalledWith('tools:kv:app.feature.enabled');
    });
  });

  // ─── Non-tautological sentinel ────────────────────────────────────────────

  describe('sentinel: confirms tests are non-tautological', () => {
    it('returns null when DB returns null (no record for key)', async () => {
      cacheManager.get.mockResolvedValue(null);
      findKeyValueService.main.mockResolvedValue(null);

      const result = await service.getKeyValue('app.nonexistent');

      expect(result).toBeNull();
      expect(findKeyValueService.main).toHaveBeenCalledTimes(1);
    });
  });
});
