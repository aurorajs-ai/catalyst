import {
  FixtureFindStatefulItemByIdService,
  FixtureUpdateStatefulItemByIdService,
} from '@app/fixture/stateful-item/index.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_RULES_ENGINE_REGISTRAR,
  type AutomationRulesEngineActionContext,
  type AutomationRulesEngineEntityDeclaration,
} from '@bridges/automation/rules-engine/index.js';
import { Test } from '@nestjs/testing';
import { FixtureRulesEngineRegistration } from './fixture-rules-engine.registration.js';

type Item = { id: string; code: string; channel?: string | null; stateId: string };

describe('FixtureRulesEngineRegistration', () => {
  const registrar = { registerEntity: vi.fn(), registerOperator: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const options = { transaction: { tag: 'tx' } } as unknown as RepositoryOptions;
  let registration: FixtureRulesEngineRegistration;

  const declared = async (): Promise<AutomationRulesEngineEntityDeclaration<Item>> => {
    await registration.onApplicationBootstrap();
    return registrar.registerEntity.mock.calls[0][0];
  };

  const actionContext = (
    overrides: Partial<AutomationRulesEngineActionContext<Item>> = {},
  ): AutomationRulesEngineActionContext<Item> => ({
    entityType: 'FixtureStatefulItem',
    item: { id: 'item-1', code: 'A-1', channel: '1', stateId: 'state-1' },
    parameters: {},
    options,
    facts: { get: vi.fn() },
    destinations: { findByCode: vi.fn(), findByField: vi.fn() },
    ...overrides,
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    registrar.registerEntity.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        FixtureRulesEngineRegistration,
        { provide: AUTOMATION_RULES_ENGINE_REGISTRAR, useValue: registrar },
        { provide: FixtureFindStatefulItemByIdService, useValue: findByIdService },
        { provide: FixtureUpdateStatefulItemByIdService, useValue: updateByIdService },
      ],
    }).compile();

    registration = moduleRef.get(FixtureRulesEngineRegistration);
  });

  it('registers the FixtureStatefulItem entity ONCE at bootstrap, through the registrar token', async () => {
    await registration.onApplicationBootstrap();

    expect(registrar.registerEntity).toHaveBeenCalledTimes(1);
    expect(registrar.registerEntity.mock.calls[0][0]).toMatchObject({
      entityType: 'FixtureStatefulItem',
    });
  });

  it('declares the fields CODE, CHANNEL and STATE and the actions RECORD_DESTINATIONS and FAIL', async () => {
    const declaration = await declared();

    expect(declaration.fields.map((f) => f.code).sort()).toEqual(['CHANNEL', 'CODE', 'STATE']);
    expect(declaration.actions.map((a) => a.code).sort()).toEqual(['FAIL', 'RECORD_DESTINATIONS']);
    expect(declaration.actions.some((a) => a.code === 'MOVE_TO_STATE')).toBe(false);
  });

  it('resolves CODE and CHANNEL from the in-memory item', async () => {
    const declaration = await declared();
    const field = (code: string) => declaration.fields.find((f) => f.code === code)!;
    const item: Item = { id: 'item-1', code: 'A-1', channel: '7', stateId: 's' };

    expect(await field('CODE').resolve(item, options)).toBe('A-1');
    expect(await field('CHANNEL').resolve(item, options)).toBe('7');
    expect(await field('CHANNEL').resolve({ ...item, channel: null }, options)).toBeNull();
  });

  it('resolves STATE from the PERSISTED item through the find service with the given options, never from the in-memory item', async () => {
    findByIdService.main.mockResolvedValue({ id: 'item-1', state: { code: 'READY' } });
    const declaration = await declared();
    const state = declaration.fields.find((f) => f.code === 'STATE')!;

    // The in-memory item still points at an older state id: only the stored row is trusted.
    const value = await state.resolve(
      { id: 'item-1', code: 'A-1', channel: null, stateId: 'stale' },
      options,
    );

    expect(value).toBe('READY');
    expect(findByIdService.main).toHaveBeenCalledWith(
      'item-1',
      { relations: { state: true } },
      { repositoryOptions: options },
    );
  });

  it('binds MOVE_TO_STATE: reads stateId from the item and writes it through the update service with the given options', async () => {
    updateByIdService.main.mockResolvedValue(undefined);
    const declaration = await declared();
    const binding = declaration.stateMachine!;

    expect(binding.readStateId({ id: 'item-1', code: 'A-1', stateId: 'state-9' })).toBe('state-9');

    await binding.writeStateId('item-1', 'state-2', options);

    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: 'item-1', stateId: 'state-2' },
      undefined,
      { repositoryOptions: options },
    );
  });

  describe('RECORD_DESTINATIONS', () => {
    const snapshot = {
      code: '1',
      name: 'One',
      mailboxes: [
        { id: 'm1', name: 'A', email: 'a@example.com' },
        { id: 'm2', name: 'B', email: 'b@example.com' },
      ],
    };

    const action = async () =>
      (await declared()).actions.find((a) => a.code === 'RECORD_DESTINATIONS')!;

    it('resolves by a fixed destination code and returns the emails', async () => {
      const findByCode = vi.fn().mockResolvedValue(snapshot);
      const context = actionContext({
        parameters: { destinationCode: '1' },
        destinations: { findByCode, findByField: vi.fn() },
      });

      const output = await (await action()).execute(context);

      expect(findByCode).toHaveBeenCalledWith('1');
      expect(output).toEqual({ emails: ['a@example.com', 'b@example.com'] });
    });

    it('resolves by a field when the parameter is destinationField', async () => {
      const findByField = vi.fn().mockResolvedValue(snapshot);
      const findByCode = vi.fn();
      const context = actionContext({
        parameters: { destinationField: 'CHANNEL' },
        destinations: { findByCode, findByField },
      });

      const output = await (await action()).execute(context);

      expect(findByField).toHaveBeenCalledWith('CHANNEL');
      expect(findByCode).not.toHaveBeenCalled();
      expect(output).toEqual({ emails: ['a@example.com', 'b@example.com'] });
    });

    it('throws when the destination does not resolve', async () => {
      const context = actionContext({
        parameters: { destinationCode: 'missing' },
        destinations: { findByCode: vi.fn().mockResolvedValue(null), findByField: vi.fn() },
      });

      await expect((await action()).execute(context)).rejects.toThrow(/missing/);
    });

    it('throws when neither destinationCode nor destinationField is given', async () => {
      await expect((await action()).execute(actionContext())).rejects.toThrow(
        /destinationCode|destinationField/,
      );
    });
  });

  it('FAIL always throws', async () => {
    const fail = (await declared()).actions.find((a) => a.code === 'FAIL')!;

    await expect(fail.execute(actionContext())).rejects.toThrow();
  });
});
