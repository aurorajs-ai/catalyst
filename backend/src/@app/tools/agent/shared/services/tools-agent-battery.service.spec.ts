import { Logger } from '@nestjs/common';
import { ToolsAgentBatteryService } from './tools-agent-battery.service.js';

/** The order of the batteries of one process, without a database. */
describe('ToolsAgentBatteryService.start', () => {
  let service: ToolsAgentBatteryService;
  let events: string[];
  let pending: Map<string, { resolve: () => void; reject: (error: Error) => void }>;
  let failed: string[];
  let logged: unknown[][];

  const settle = () => new Promise((resolve) => setImmediate(resolve));

  beforeEach(() => {
    const Service = ToolsAgentBatteryService as unknown as new () => ToolsAgentBatteryService;
    service = new Service();
    events = [];
    failed = [];
    logged = [];
    pending = new Map();
    vi.spyOn(service, 'execute').mockImplementation((id) => {
      events.push(`start ${id}`);
      return new Promise<void>((resolve, reject) => pending.set(id, { resolve, reject })).then(
        () => void events.push(`end ${id}`),
      );
    });
    vi.spyOn(service, 'fail').mockImplementation(async (id) => void failed.push(id));
    vi.spyOn(Logger.prototype, 'error').mockImplementation((...args) => void logged.push(args));
  });

  it('returns before the battery ends', async () => {
    expect(service.start('a')).toBeUndefined();
    await settle();

    expect(events).toEqual(['start a']);
  });

  it('runs one battery at a time, in the order they were started', async () => {
    service.start('a');
    service.start('b');
    service.start('c');
    await settle();
    expect(events).toEqual(['start a']);

    pending.get('a')!.resolve();
    await settle();
    expect(events).toEqual(['start a', 'end a', 'start b']);

    pending.get('b')!.resolve();
    await settle();
    expect(events).toEqual(['start a', 'end a', 'start b', 'end b', 'start c']);
  });

  it('marks a battery that throws as failed and goes on with the next one', async () => {
    service.start('a');
    service.start('b');
    await settle();

    pending.get('a')!.reject(new TypeError('value-of-a-customer'));
    await settle();

    expect(failed).toEqual(['a']);
    expect(events).toEqual(['start a', 'start b']);
    expect(logged).toEqual([['The agent battery a failed (TypeError)']]);
  });

  it('goes on when a battery cannot even be marked, logging no message', async () => {
    vi.mocked(service.fail).mockRejectedValue(new RangeError('value-of-a-customer'));
    service.start('a');
    service.start('b');
    await settle();

    pending.get('a')!.reject(new TypeError('value-of-a-customer'));
    await settle();

    expect(events).toEqual(['start a', 'start b']);
    expect(logged).toEqual([
      ['The agent battery a failed (TypeError)'],
      ['The agent battery a could not be ended (RangeError)'],
    ]);
  });
});

describe('ToolsAgentBatteryService.onApplicationBootstrap', () => {
  it.each([
    [2, [['2 agent batteries left unfinished were marked as failed']]],
    [0, []],
  ])('logs how many batteries it failed, when there is any: %i', async (count, expected) => {
    const returning = async () => Array.from({ length: count }, (_, id) => ({ id }));
    const db = { update: () => ({ set: () => ({ where: () => ({ returning }) }) }) };
    const Service = ToolsAgentBatteryService as unknown as new (
      db: unknown,
    ) => ToolsAgentBatteryService;
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);

    await new Service(db).onApplicationBootstrap();

    expect(log.mock.calls).toEqual(expected);
  });
});
