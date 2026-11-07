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

  it('declares the fields CODE, CHANNEL and STATE and the actions FORWARD, HOLD, ASSOCIATE_PARTNER and FAIL', async () => {
    const declaration = await declared();

    expect(declaration.fields.map((f) => f.code).sort()).toEqual(['CHANNEL', 'CODE', 'STATE']);
    expect(declaration.actions.map((a) => a.code).sort()).toEqual([
      'ASSOCIATE_PARTNER',
      'FAIL',
      'FORWARD',
      'HOLD',
    ]);
    // MOVE_TO_STATE is the engine's: the fixture opts in with its state binding, never declares it.
    expect(declaration.actions.some((a) => a.code === 'MOVE_TO_STATE')).toBe(false);
    expect(declaration.stateMachines?.map((binding) => binding.field)).toEqual(['stateId']);
  });

  it('types the fields: CODE and CHANNEL are TEXT without options, STATE is OPTIONS with a resolver', async () => {
    const fields = (await declared()).fields;
    const type = (code: string) => fields.find((f) => f.code === code)!;

    expect(type('CODE').valueType).toBe('TEXT');
    expect(type('CODE').options).toBeUndefined();
    expect(type('CHANNEL').valueType).toBe('TEXT');
    expect(type('CHANNEL').options).toBeUndefined();
    expect(type('STATE').valueType).toBe('OPTIONS');
    expect(type('STATE').options).toEqual(expect.any(Function));
  });

  it('declares the typed parameters of the PRD-like actions', async () => {
    const actions = (await declared()).actions;
    const parameters = (code: string) =>
      actions
        .find((a) => a.code === code)!
        .parameters?.map(({ code, type, required, options }) => ({
          code,
          type,
          required,
          hasOptions: !!options,
        }));

    expect(parameters('FORWARD')).toEqual([
      { code: 'recipients', type: 'EMAIL_LIST', required: true, hasOptions: false },
    ]);
    expect(parameters('HOLD')).toEqual([
      { code: 'days', type: 'NUMBER', required: true, hasOptions: false },
    ]);
    expect(parameters('ASSOCIATE_PARTNER')).toEqual([
      { code: 'partnerCode', type: 'REFERENCE', required: true, hasOptions: true },
    ]);
    expect(parameters('FAIL')).toBeUndefined();
  });

  describe('options resolvers', () => {
    const partnerOptions = async () =>
      (await declared()).actions
        .find((a) => a.code === 'ASSOCIATE_PARTNER')!
        .parameters!.find((p) => p.code === 'partnerCode')!.options!;
    const stateOptions = async () =>
      (await declared()).fields.find((f) => f.code === 'STATE')!.options!;

    it('searches the partners by a case-insensitive text and returns code and label only', async () => {
      const found = await (await partnerOptions())({ search: 'acm', limit: 50 });

      expect(found).toEqual([{ code: 'P-1', label: 'Acme Corporation' }]);
    });

    it('resolves exactly the partner codes it is given, ignoring unknown ones', async () => {
      const found = await (await partnerOptions())({ codes: ['P-2', 'P-1', 'P-99'], limit: 50 });

      expect(found.map((option) => option.code).sort()).toEqual(['P-1', 'P-2']);
    });

    it('offers the five fake partners when there is neither search nor codes, up to the limit', async () => {
      const resolver = await partnerOptions();

      expect(await resolver({ limit: 50 })).toHaveLength(5);
      expect(await resolver({ limit: 2 })).toHaveLength(2);
    });

    it('offers the states of the fixture machine for the STATE field, by search and by codes', async () => {
      const resolver = await stateOptions();

      expect((await resolver({ search: 'ready', limit: 50 })).map((o) => o.code)).toEqual([
        'READY',
      ]);
      expect(await resolver({ codes: ['SENT', 'RECEIVED'], limit: 50 })).toEqual([
        { code: 'RECEIVED', label: 'Received' },
        { code: 'SENT', label: 'Sent' },
      ]);
      expect((await resolver({ limit: 50 })).map((o) => o.code)).toEqual(
        expect.arrayContaining(['RECEIVED', 'READY', 'SENT', 'ERROR', 'ARCHIVED']),
      );
    });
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
    const binding = declaration.stateMachines![0];

    expect(binding.readStateId({ id: 'item-1', code: 'A-1', stateId: 'state-9' })).toBe('state-9');

    await binding.writeStateId('item-1', 'state-2', options);

    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: 'item-1', stateId: 'state-2' },
      undefined,
      { repositoryOptions: options },
    );
  });

  describe('side-effect-free actions return their parameters as output', () => {
    const run = async (code: string, parameters: Record<string, unknown>) =>
      (await declared()).actions
        .find((a) => a.code === code)!
        .execute(actionContext({ parameters }));

    it.each([
      ['FORWARD', { recipients: ['1@contoso.com', '2@contoso.com'] }],
      ['HOLD', { days: 3 }],
      ['ASSOCIATE_PARTNER', { partnerCode: 'P-1' }],
    ])('%s', async (code, parameters) => {
      await expect(run(code, parameters)).resolves.toEqual(parameters);
    });
  });

  it('FAIL always throws', async () => {
    const fail = (await declared()).actions.find((a) => a.code === 'FAIL')!;

    await expect(fail.execute(actionContext())).rejects.toThrow();
  });
});
