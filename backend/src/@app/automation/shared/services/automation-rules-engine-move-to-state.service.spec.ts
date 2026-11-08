import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
} from '@bridges/automation/state-machine/index.js';
import { Test } from '@nestjs/testing';
import { AutomationRulesEngineMoveToStateService } from './automation-rules-engine-move-to-state.service.js';

const options = { marker: 'ACTION_SAVEPOINT' } as RepositoryOptions;
const item = { id: 'item-1' };

const state = (id: string, code: string) => ({
  id,
  code,
  name: code,
  color: null,
  categoryCode: 'ANY',
  isInitial: false,
});

describe('AutomationRulesEngineMoveToStateService', () => {
  const reader = { findStateByCode: vi.fn() };
  const transitioner = { transition: vi.fn(), enter: vi.fn() };
  const stateBinding = { field: 'stateId', readStateId: vi.fn(), writeStateId: vi.fn() };
  const reviewBinding = { field: 'reviewStateId', readStateId: vi.fn(), writeStateId: vi.fn() };
  const calls: string[] = [];
  let service: AutomationRulesEngineMoveToStateService;

  const states: Record<string, ReturnType<typeof state>> = {
    READY: state('s-ready', 'READY'),
    SENT: state('s-sent', 'SENT'),
  };

  const move = (stateCode: unknown, runState: Record<string, string>) =>
    service.main({
      entityType: 'Thing',
      item,
      parameters: { stateCode },
      options,
      stateBindings: [stateBinding, reviewBinding],
      runState,
    });

  beforeEach(async () => {
    vi.clearAllMocks();
    calls.length = 0;
    reader.findStateByCode.mockImplementation(
      async (_entityType: string, field: string, code: string) => {
        calls.push(`find:${field}:${code}`);
        return states[code] ?? null;
      },
    );
    transitioner.transition.mockImplementation(async (...args: unknown[]) => {
      calls.push('transition');
      return states[Object.values(states).find((s) => s.id === args[4])!.code];
    });
    for (const binding of [stateBinding, reviewBinding]) {
      binding.writeStateId.mockImplementation(async () => {
        calls.push(`write:${binding.field}`);
      });
    }

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationRulesEngineMoveToStateService,
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: reader },
        { provide: AUTOMATION_STATE_MACHINE_TRANSITIONER, useValue: transitioner },
      ],
    }).compile();

    service = moduleRef.get(AutomationRulesEngineMoveToStateService);
  });

  it('resolves the code, transitions automatically with no account from the current state, then writes the state', async () => {
    const runState = { stateId: 's-received' };

    const output = await move('stateId:READY', runState);

    expect(reader.findStateByCode).toHaveBeenCalledWith('Thing', 'stateId', 'READY');
    expect(transitioner.transition).toHaveBeenCalledWith(
      'Thing',
      'stateId',
      'item-1',
      's-received',
      's-ready',
      true,
      null,
      options,
    );
    expect(stateBinding.writeStateId).toHaveBeenCalledWith('item-1', 's-ready', options);
    expect(calls).toEqual(['find:stateId:READY', 'transition', 'write:stateId']);
    expect(output).toEqual({
      fromStateId: 's-received',
      toStateId: 's-ready',
      toStateCode: 'READY',
    });
    expect(runState.stateId).toBe('s-ready');
  });

  it('fails on an unknown state code without transitioning, writing or moving the run state', async () => {
    const runState = { stateId: 's-received' };

    await expect(move('stateId:NOPE', runState)).rejects.toThrow(/NOPE/);

    expect(transitioner.transition).not.toHaveBeenCalled();
    expect(stateBinding.writeStateId).not.toHaveBeenCalled();
    expect(runState.stateId).toBe('s-received');
  });

  it('fails when the machine rejects the transition, without writing the state or moving the run state', async () => {
    transitioner.transition.mockRejectedValue(new Error('no automatic edge'));
    const runState = { stateId: 's-received' };

    await expect(move('stateId:SENT', runState)).rejects.toThrow('no automatic edge');

    expect(stateBinding.writeStateId).not.toHaveBeenCalled();
    expect(runState.stateId).toBe('s-received');
  });

  it('does not move the run state when the consumer fails to write the new state', async () => {
    stateBinding.writeStateId.mockRejectedValue(new Error('write failed'));
    const runState = { stateId: 's-received' };

    await expect(move('stateId:READY', runState)).rejects.toThrow('write failed');

    expect(runState.stateId).toBe('s-received');
  });

  it('succeeds with isUnchanged and calls neither the machine nor the consumer when already in the target state', async () => {
    const runState = { stateId: 's-ready' };

    const output = await move('stateId:READY', runState);

    expect(output).toEqual({ isUnchanged: true });
    expect(transitioner.transition).not.toHaveBeenCalled();
    expect(stateBinding.writeStateId).not.toHaveBeenCalled();
    expect(runState.stateId).toBe('s-ready');
  });

  it('starts a second move from the state the first one left', async () => {
    const runState = { stateId: 's-received' };

    await move('stateId:READY', runState);
    await move('stateId:SENT', runState);

    expect(transitioner.transition.mock.calls.map((call) => [call[3], call[4]])).toEqual([
      ['s-received', 's-ready'],
      ['s-ready', 's-sent'],
    ]);
    expect(runState.stateId).toBe('s-sent');
  });

  it('moves the machine of the field named in the value and writes only that field', async () => {
    const runState = { stateId: 's-received', reviewStateId: 's-pending' };

    await move('reviewStateId:SENT', runState);

    expect(reader.findStateByCode).toHaveBeenCalledWith('Thing', 'reviewStateId', 'SENT');
    expect(transitioner.transition).toHaveBeenCalledWith(
      'Thing',
      'reviewStateId',
      'item-1',
      's-pending',
      's-sent',
      true,
      null,
      options,
    );
    expect(reviewBinding.writeStateId).toHaveBeenCalledWith('item-1', 's-sent', options);
    expect(stateBinding.writeStateId).not.toHaveBeenCalled();
    expect(runState).toEqual({ stateId: 's-received', reviewStateId: 's-sent' });
  });

  it('keeps the run state of each field apart', async () => {
    const runState = { stateId: 's-received', reviewStateId: 's-pending' };

    await move('stateId:READY', runState);
    await move('reviewStateId:SENT', runState);

    expect(transitioner.transition.mock.calls.map((call) => [call[1], call[3], call[4]])).toEqual([
      ['stateId', 's-received', 's-ready'],
      ['reviewStateId', 's-pending', 's-sent'],
    ]);
  });

  it('splits the value on the first colon only', async () => {
    states['A:B'] = state('s-ab', 'A:B');

    await move('stateId:A:B', { stateId: 's-received', reviewStateId: 's-pending' });

    expect(reader.findStateByCode).toHaveBeenCalledWith('Thing', 'stateId', 'A:B');
  });

  it.each(['READY', ':READY', 'stateId:'])(
    'fails without calling the machine when the value %j is not field:code',
    async (stateCode) => {
      await expect(move(stateCode, { stateId: 's-received' })).rejects.toThrow(/field:code/);

      expect(reader.findStateByCode).not.toHaveBeenCalled();
      expect(transitioner.transition).not.toHaveBeenCalled();
    },
  );

  it('fails when the field is not bound to the entity, without calling the machine', async () => {
    await expect(move('ghostId:READY', { stateId: 's-received' })).rejects.toThrow(/ghostId/);

    expect(reader.findStateByCode).not.toHaveBeenCalled();
    expect(transitioner.transition).not.toHaveBeenCalled();
  });

  it.each([undefined, null, '', 5, {}])(
    'fails without calling the machine when the stateCode parameter is %j',
    async (stateCode) => {
      await expect(move(stateCode, { stateId: 's-received' })).rejects.toThrow(/stateCode/);

      expect(reader.findStateByCode).not.toHaveBeenCalled();
      expect(transitioner.transition).not.toHaveBeenCalled();
    },
  );
});
