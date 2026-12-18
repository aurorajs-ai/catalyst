import { keyValues } from '@app/auditing/auditing.seed.js';
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from '@aurorajs.dev/core-back';
import type { IToolsKeyValueSeeder } from '@bridges/tools/key-value/ports/index.js';
import { createHash } from 'node:crypto';
import type { Mock } from 'vitest';
import { AuditingSeeder } from './auditing.seeder.js';

/** RFC 4122 UUIDv5, written out because the backend has no `uuid` dependency. */
function uuidv5(name: string, namespace: string): string {
  const hash = createHash('sha1')
    .update(Buffer.from(namespace.replace(/-/g, ''), 'hex'))
    .update(name)
    .digest();
  hash[6] = (hash[6]! & 0x0f) | 0x50;
  hash[8] = (hash[8]! & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

describe('AuditingSeeder', () => {
  let seedAll: Mock;
  let seeder: AuditingSeeder;

  beforeEach(() => {
    seedAll = vi.fn().mockResolvedValue(undefined);
    seeder = new AuditingSeeder({ seedAll } as unknown as IToolsKeyValueSeeder);
  });

  it('seeds the retention key-value through the tools port, keyed by id', async () => {
    await seeder.onApplicationBootstrap();

    expect(seedAll).toHaveBeenCalledTimes(1);
    expect(seedAll.mock.calls[0][0]).toBe(keyValues);
    expect(seedAll.mock.calls[0][1]).toMatchObject({ conflictTarget: ['id'] });
    expect(keyValues).toEqual([
      expect.objectContaining({
        key: 'auditing.retentionDays',
        type: 'NUMBER',
        value: '365',
        isActive: true,
      }),
      expect.objectContaining({
        key: 'auditing.httpCommunication.retentionDays',
        type: 'NUMBER',
        value: '30',
        isActive: true,
      }),
    ]);
  });

  it('gives every key a fixed UUIDv5 of its name under one namespace, so a reboot finds the same row', () => {
    for (const { id, key } of keyValues) {
      expect(id).toBe(uuidv5(key, '3eb6ecd7-2f06-4d41-934c-3f813c96982a'));
    }
    expect(new Set(keyValues.map((k) => k.id)).size).toBe(keyValues.length);
  });

  it('never updates `value` on conflict, so a retention an operator set survives every boot', async () => {
    await seeder.onApplicationBootstrap();

    const { conflictUpdateFields } = seedAll.mock.calls[0][1] as { conflictUpdateFields: string[] };
    expect(conflictUpdateFields).not.toContain('value');
    expect(conflictUpdateFields.length).toBeGreaterThan(0);
  });

  it('seeds inside a system request context declared as auditing.seeder', async () => {
    let actor: unknown;
    seedAll.mockImplementation(async () => {
      actor = RequestContext.actor;
    });

    await seeder.onApplicationBootstrap();

    expect(actor).toEqual({ kind: REQUEST_CONTEXT_ACTOR_KIND.SYSTEM, id: 'auditing.seeder' });
  });

  it('waits for the seeding to finish, so a failure surfaces at boot instead of being dropped', async () => {
    seedAll.mockRejectedValue(new Error('db down'));

    await expect(seeder.onApplicationBootstrap()).rejects.toThrow('db down');
  });
});
