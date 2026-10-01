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
  const stateBinding = { readStateId: vi.fn(), writeStateId: vi.fn() };
  const calls: string[] = [];
  let service: AutomationRulesEngineMoveToStateService;

  const states: Record<string, ReturnType<typeof state>> = {
    READY: state('s-ready', 'READY'),
    SENT: state('s-sent', 'SENT'),
  };

  const move = (stateCode: unknown, runState: { stateId: string }) =>
    service.main({
      entityType: 'Thing',
      item,
      parameters: { stateCode },
      options,
      stateBinding,
      runState,
    });

  beforeEach(async () => {
    vi.clearAllMocks();
    calls.length = 0;
    reader.findStateByCode.mockImplementation(async (_entityType: string, code: string) => {
      calls.push(`find:${code}`);
      return states[code] ?? null;
    });
    transitioner.transition.mockImplementation(async (...args: unknown[]) => {
      calls.push('transition');
      return states[Object.values(states).find((s) => s.id === args[3])!.code];
    });
    stateBinding.writeStateId.mockImplementation(async () => {
      calls.push('write');
    });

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

    const output = await move('READY', runState);

    expect(reader.findStateByCode).toHaveBeenCalledWith('Thing', 'READY');
    expect(transitioner.transition).toHaveBeenCalledWith(
      'Thing',
      'item-1',
      's-received',
      's-ready',
      true,
      null,
      options,
    );
    expect(stateBinding.writeStateId).toHaveBeenCalledWith('item-1', 's-ready', options);
    expect(calls).toEqual(['find:READY', 'transition', 'write']);
    expect(output).toEqual({
      fromStateId: 's-received',
      toStateId: 's-ready',
      toStateCode: 'READY',
    });
    expect(runState.stateId).toBe('s-ready');
  });

  it('fails on an unknown state code without transitioning, writing or moving the run state', async () => {
    const runState = { stateId: 's-received' };

    await expect(move('NOPE', runState)).rejects.toThrow(/NOPE/);

    expect(transitioner.transition).not.toHaveBeenCalled();
    expect(stateBinding.writeStateId).not.toHaveBeenCalled();
    expect(runState.stateId).toBe('s-received');
  });

  it('fails when the machine rejects the transition, without writing the state or moving the run state', async () => {
    transitioner.transition.mockRejectedValue(new Error('no automatic edge'));
    const runState = { stateId: 's-received' };

    await expect(move('SENT', runState)).rejects.toThrow('no automatic edge');

    expect(stateBinding.writeStateId).not.toHaveBeenCalled();
    expect(runState.stateId).toBe('s-received');
  });

  it('does not move the run state when the consumer fails to write the new state', async () => {
    stateBinding.writeStateId.mockRejectedValue(new Error('write failed'));
    const runState = { stateId: 's-received' };

    await expect(move('READY', runState)).rejects.toThrow('write failed');

    expect(runState.stateId).toBe('s-received');
  });

  it('succeeds with isUnchanged and calls neither the machine nor the consumer when already in the target state', async () => {
    const runState = { stateId: 's-ready' };

    const output = await move('READY', runState);

    expect(output).toEqual({ isUnchanged: true });
    expect(transitioner.transition).not.toHaveBeenCalled();
    expect(stateBinding.writeStateId).not.toHaveBeenCalled();
    expect(runState.stateId).toBe('s-ready');
  });

  it('starts a second move from the state the first one left', async () => {
    const runState = { stateId: 's-received' };

    await move('READY', runState);
    await move('SENT', runState);

    expect(transitioner.transition.mock.calls.map((call) => [call[2], call[3]])).toEqual([
      ['s-received', 's-ready'],
      ['s-ready', 's-sent'],
    ]);
    expect(runState.stateId).toBe('s-sent');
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
