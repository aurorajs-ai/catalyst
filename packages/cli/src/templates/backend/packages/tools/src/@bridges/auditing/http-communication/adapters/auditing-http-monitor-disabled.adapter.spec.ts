import { HttpService } from '@nestjs/axios';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { firstValueFrom } from 'rxjs';
import { AuditingHttpMonitorDisabledAdapter } from './auditing-http-monitor-disabled.adapter.js';

describe('AuditingHttpMonitorDisabledAdapter', () => {
  const monitor = new AuditingHttpMonitorDisabledAdapter();
  const realFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it('createHttpService returns a plain HttpService that makes the real call', async () => {
    const http = monitor.createHttpService({ system: 'sap', level: 'PAYLOAD' });
    http.axiosRef.defaults.adapter = async (config: InternalAxiosRequestConfig) =>
      ({
        data: { ok: 1 },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
        request: {},
      }) as AxiosResponse;

    const response = await firstValueFrom(http.get('http://sap/x'));

    expect(http).toBeInstanceOf(HttpService);
    expect(response.data).toEqual({ ok: 1 });
  });

  it('createFetch performs the real fetch', async () => {
    const fake = vi.fn().mockResolvedValue(new Response('ok'));
    globalThis.fetch = fake as never;

    const response = await monitor.createFetch({ system: 'anthropic', level: 'PAYLOAD' })(
      'http://x',
      {
        method: 'POST',
      },
    );

    expect(await response.text()).toBe('ok');
    expect(fake).toHaveBeenCalledWith('http://x', { method: 'POST' });
  });

  it('withBusinessKey just runs the function', () => {
    expect(monitor.withBusinessKey('k', () => 7)).toBe(7);
  });

  it('still validates declarations, so a typo does not wait for the switch to be turned on', () => {
    expect(() => monitor.createHttpService({ system: 'Bad Name', level: 'PAYLOAD' })).toThrow(
      /'Bad Name'/,
    );
    expect(() => monitor.createFetch({ system: 'sap', level: 'FULL' as never })).toThrow(/'sap'/);
  });
});
