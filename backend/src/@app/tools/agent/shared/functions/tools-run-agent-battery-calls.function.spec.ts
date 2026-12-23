import { ToolsAgentRunError } from '@bridges/tools/agent/index.js';
import {
  toolsRetryAgentCall,
  toolsRunWithLimit,
} from './tools-run-agent-battery-calls.function.js';

const failure = (code: 'PROVIDER_FAILED' | 'REFUSAL') => new ToolsAgentRunError(code, code);

describe('toolsRetryAgentCall', () => {
  const sleeps: number[] = [];
  const sleep = async (ms: number) => void sleeps.push(ms);
  beforeEach(() => (sleeps.length = 0));

  const callFailing = (...errors: Error[]) => {
    let calls = 0;
    const call = async () => {
      const error = errors[calls++];
      if (error) throw error;
      return calls;
    };
    return call;
  };

  it('waits longer and tries again while the provider does not answer', async () => {
    const call = callFailing(failure('PROVIDER_FAILED'), failure('PROVIDER_FAILED'));

    await expect(toolsRetryAgentCall(call, [10, 20, 30], sleep)).resolves.toBe(3);
    expect(sleeps).toEqual([10, 20]);
  });

  it('gives up after the last delay', async () => {
    const down = failure('PROVIDER_FAILED');
    const call = callFailing(down, down, down);

    await expect(toolsRetryAgentCall(call, [10, 20], sleep)).rejects.toBe(down);
    expect(sleeps).toEqual([10, 20]);
  });

  it('does not repeat a call that another attempt cannot change', async () => {
    const refusal = failure('REFUSAL');

    await expect(toolsRetryAgentCall(callFailing(refusal), [10], sleep)).rejects.toBe(refusal);
    expect(sleeps).toEqual([]);
  });
});

describe('toolsRunWithLimit', () => {
  it('keeps the results in order and never runs more than the limit at once', async () => {
    let running = 0;
    let most = 0;
    const tasks = [30, 5, 20, 1, 10].map((ms, index) => async () => {
      most = Math.max(most, ++running);
      await new Promise((resolve) => setTimeout(resolve, ms));
      running--;
      return index;
    });

    await expect(toolsRunWithLimit(tasks, 2)).resolves.toEqual([0, 1, 2, 3, 4]);
    expect(most).toBe(2);
  });
});
