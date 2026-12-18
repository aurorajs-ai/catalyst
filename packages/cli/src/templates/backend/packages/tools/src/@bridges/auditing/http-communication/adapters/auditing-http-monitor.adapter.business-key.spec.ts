import type { AuditingHttpCommunicationRecord } from '@app/auditing/http-communication/index.js';
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from '@aurorajs.dev/core-back';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { firstValueFrom } from 'rxjs';
import { AuditingHttpMonitorAdapter } from './auditing-http-monitor.adapter.js';

const identity = {
  actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.SYSTEM, id: 'job' },
  impersonatedBy: null,
  tenants: [],
  correlationId: 'c1',
};

describe('AuditingHttpMonitorAdapter — withBusinessKey', () => {
  let recorded: AuditingHttpCommunicationRecord[];
  let monitor: AuditingHttpMonitorAdapter;
  let call: () => Promise<unknown>;

  beforeEach(() => {
    recorded = [];
    monitor = new AuditingHttpMonitorAdapter({
      record: (r: AuditingHttpCommunicationRecord) => recorded.push(r),
    } as never);
    const http = monitor.createHttpService({ system: 'northwind', level: 'METADATA' });
    http.axiosRef.defaults.adapter = async (config: InternalAxiosRequestConfig) =>
      ({
        data: {},
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
        request: {},
      }) as AxiosResponse;
    // The capture runs detached (`setImmediate`): one turn lets the record land before the next step.
    call = async () => {
      const response = await firstValueFrom(http.get('http://northwind/x'));
      await new Promise((resolve) => setImmediate(resolve));
      return response;
    };
  });

  const run = <T>(fn: () => T) => RequestContext.run(identity, fn);

  it('applies the key to every monitored call in the scope, through an awaited chain', async () => {
    await run(() =>
      monitor.withBusinessKey('2026/000123', async () => {
        await call();
        await new Promise((resolve) => setTimeout(resolve, 1));
        await call();
      }),
    );

    expect(recorded.map((r) => r.businessKey)).toEqual(['2026/000123', '2026/000123']);
  });

  it('lets a nested scope win and restores the outer key afterwards', async () => {
    await run(() =>
      monitor.withBusinessKey('outer', async () => {
        await monitor.withBusinessKey('inner', () => call());
        await call();
      }),
    );

    expect(recorded.map((r) => r.businessKey)).toEqual(['inner', 'outer']);
  });

  it('gives a null key to a call outside any scope', async () => {
    await run(() => call());

    expect(recorded[0]!.businessKey).toBeNull();
  });

  it('returns what the scoped function returns', async () => {
    await expect(run(() => monitor.withBusinessKey('k', async () => 42))).resolves.toBe(42);
  });

  it.each([
    ['empty', ''],
    ['over 255 characters', 'k'.repeat(256)],
  ])('throws synchronously at the call site for a key that is %s', (_label, key) => {
    const fn = vi.fn();

    expect(() => monitor.withBusinessKey(key, fn)).toThrow();
    expect(fn).not.toHaveBeenCalled();
  });

  it('accepts a key of exactly 255 characters', async () => {
    await run(() => monitor.withBusinessKey('k'.repeat(255), () => call()));

    expect(recorded[0]!.businessKey).toHaveLength(255);
  });
});
