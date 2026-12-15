import { keyValues } from '@app/tools/tools.seed.js';
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from '@aurorajs.dev/core-back';
import type { IToolsKeyValueSeeder } from '@bridges/tools/key-value/ports/index.js';
import type { Mock } from 'vitest';
import { ToolsSeeder } from './tools.seeder.js';

describe('ToolsSeeder', () => {
  let seedAll: Mock;
  let seeder: ToolsSeeder;

  beforeEach(() => {
    seedAll = vi.fn().mockResolvedValue(undefined);
    seeder = new ToolsSeeder({ seedAll } as unknown as IToolsKeyValueSeeder);
  });

  it('seeds the tools key-values through the tools port, keyed by id', async () => {
    await seeder.onApplicationBootstrap();

    expect(seedAll).toHaveBeenCalledTimes(1);
    expect(seedAll.mock.calls[0][0]).toBe(keyValues);
    expect(seedAll.mock.calls[0][1]).toMatchObject({ conflictTarget: ['id'] });
  });

  it('never updates `value` on conflict, so a value an administrator set survives every boot', async () => {
    await seeder.onApplicationBootstrap();

    const { conflictUpdateFields } = seedAll.mock.calls[0][1] as { conflictUpdateFields: string[] };
    expect(conflictUpdateFields).not.toContain('value');
    expect(conflictUpdateFields.length).toBeGreaterThan(0);
  });

  it.each([
    ['tools.assistant.isPushToTalkEnabled', 'BOOLEAN'],
    ['tools.assistant.isHandsFreeEnabled', 'BOOLEAN'],
    ['tools.assistant.voiceId', 'STRING'],
  ])('declares the voice key-value %s as %s with a null value', (key, type) => {
    expect(keyValues.filter((keyValue) => keyValue.key === key)).toEqual([
      expect.objectContaining({ key, type, value: null }),
    ]);
  });

  it('seeds inside a system request context declared as tools.seeder', async () => {
    let seenActor: unknown;
    let seenTenants: readonly string[] | undefined;
    seedAll.mockImplementation(async () => {
      seenActor = RequestContext.actor;
      seenTenants = RequestContext.tenants;
    });

    await seeder.onApplicationBootstrap();

    expect(seenActor).toEqual({ kind: REQUEST_CONTEXT_ACTOR_KIND.SYSTEM, id: 'tools.seeder' });
    expect(seenTenants).toEqual([]);
  });

  it('waits for the seeding to finish, so a failure surfaces at boot instead of being dropped', async () => {
    seedAll.mockRejectedValue(new Error('db down'));

    await expect(seeder.onApplicationBootstrap()).rejects.toThrow('db down');
  });
});
