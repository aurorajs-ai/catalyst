import { ToolsAgentRunError } from '@bridges/tools/agent/index.js';
import { setTimeout } from 'node:timers/promises';

/**
 * Repeats a call the provider did not answer (network, rate limit or overload), waiting the next
 * delay each time. Every other failure is thrown at once, because repeating cannot change it.
 */
export async function toolsRetryAgentCall<T>(
  call: () => Promise<T>,
  delaysMs: readonly number[],
  sleep: (ms: number) => Promise<unknown> = setTimeout,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      const isBusy = error instanceof ToolsAgentRunError && error.code === 'PROVIDER_FAILED';
      if (!isBusy || attempt >= delaysMs.length) throw error;
      await sleep(delaysMs[attempt]);
    }
  }
}

/** Runs the tasks in their order with at most `limit` at once, and keeps their results in order. */
export async function toolsRunWithLimit<T>(
  tasks: (() => Promise<T>)[],
  limit: number,
): Promise<T[]> {
  const results = new Array<T>(tasks.length);
  let next = 0;
  const work = async (): Promise<void> => {
    while (next < tasks.length) {
      const index = next++;
      results[index] = await tasks[index]();
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, work));

  return results;
}
