import { keyValues } from '@app/auditing/auditing.seed.js';
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from '@aurorajs.dev/core-back';
import type { IToolsKeyValueSeeder } from '@bridges/tools/key-value/ports/index.js';
import type { Mock } from 'vitest';
import { AuditingSeeder } from './auditing.seeder.js';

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
    ]);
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
