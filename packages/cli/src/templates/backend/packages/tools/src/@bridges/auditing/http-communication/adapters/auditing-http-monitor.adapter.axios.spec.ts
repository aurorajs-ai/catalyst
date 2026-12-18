import {
  AuditingHttpCommunicationActorKindEnum,
  AuditingHttpCommunicationCaptureLevelEnum,
} from '@api/graphql.js';
import {
  BODY_CAPTURE_CEILING_BYTES,
  type AuditingHttpCommunicationRecord,
} from '@app/auditing/http-communication/index.js';
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from '@aurorajs.dev/core-back';
import { Logger } from '@nestjs/common';
import {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { Agent } from 'node:https';
import { firstValueFrom } from 'rxjs';
import { AuditingHttpMonitorAdapter } from './auditing-http-monitor.adapter.js';

const identity = {
  actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.ACCOUNT, id: 'account-1' },
  impersonatedBy: null,
  tenants: ['t1'],
  correlationId: 'c1',
};

/** The capture runs detached from the caller (`setImmediate`): one turn lets it land. */
const flush = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

/** Runs in the request context and, for an async call, waits until the detached capture is done. */
const inContext = <T>(fn: () => T): T => {
  const result = RequestContext.run(identity, fn);
  return (
    result instanceof Promise ? result.then(async (value) => (await flush(), value)) : result
  ) as T;
};

const respond = (
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown,
  headers: Record<string, string> = { 'content-type': 'application/json' },
): AxiosResponse => ({ data, status, statusText: String(status), headers, config, request: {} });

describe('AuditingHttpMonitorAdapter — axios capture', () => {
  let recorded: AuditingHttpCommunicationRecord[];
  let record: ReturnType<typeof vi.fn>;
  let monitor: AuditingHttpMonitorAdapter;
  let warn: ReturnType<typeof vi.spyOn>;
  let error: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    recorded = [];
    record = vi.fn((r: AuditingHttpCommunicationRecord) => recorded.push(r));
    monitor = new AuditingHttpMonitorAdapter({ record } as never);
    warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  const client = (
    declaration: Parameters<AuditingHttpMonitorAdapter['createHttpService']>[0],
    adapter: AxiosAdapter,
  ) => {
    const http = monitor.createHttpService(declaration);
    http.axiosRef.defaults.adapter = adapter;
    return http;
  };

  it('returns to the caller the same response it would receive without monitoring', async () => {
    let produced: AxiosResponse | undefined;
    const http = client({ system: 'sap', level: 'METADATA' }, async (config) => {
      produced = respond(config, 200, { ok: true });
      return produced;
    });

    const response = await inContext(() => firstValueFrom(http.get('http://sap/odata')));

    expect(response).toBe(produced);
  });

  it('records a METADATA call with system, method, full URL, status and duration', async () => {
    const http = client({ system: 'sap', level: 'METADATA' }, async (config) =>
      respond(config, 200, { ok: true }),
    );

    await inContext(() => firstValueFrom(http.get('http://sap/odata/Entity?$top=1')));

    expect(recorded).toHaveLength(1);
    expect(recorded[0]).toMatchObject({
      system: 'sap',
      captureLevel: AuditingHttpCommunicationCaptureLevelEnum.METADATA,
      method: 'GET',
      url: 'http://sap/odata/Entity?$top=1',
      status: 200,
      error: null,
      requestHeaders: null,
      responseHeaders: null,
      requestBody: null,
      responseBody: null,
      requestBodySize: null,
      responseBodySize: null,
      requestBodyTruncated: false,
      responseBodyTruncated: false,
    });
    expect(recorded[0]!.durationMs).toBeGreaterThanOrEqual(0);
    expect(new Date(recorded[0]!.startedAt).toString()).not.toBe('Invalid Date');
    expect(recorded[0]).not.toHaveProperty('createdAt');
  });

  it('records PAYLOAD headers (sensitive ones masked) and the serialized bodies', async () => {
    const http = client(
      { system: 'sap', level: 'PAYLOAD', maskedBodyFields: ['access_token'] },
      async (config) =>
        respond(
          config,
          200,
          { data: { access_token: 'x', expires_in: 3600 } },
          { 'content-type': 'application/json', 'set-cookie': 'a=b' },
        ),
    );

    await inContext(() =>
      firstValueFrom(
        http.post(
          'http://sap/token',
          { hello: 'world' },
          { headers: { Authorization: 'Bearer abc', 'X-Request-Id': 'r1' } },
        ),
      ),
    );

    const [r] = recorded;
    expect(r!.requestHeaders).toMatchObject({ authorization: '[masked]', 'x-request-id': 'r1' });
    expect(r!.responseHeaders).toMatchObject({ 'set-cookie': '[masked]' });
    expect(r!.requestBody).toBe('{"hello":"world"}');
    expect(r!.requestBodySize).toBe(Buffer.byteLength('{"hello":"world"}'));
    expect(r!.responseBody).toBe('{"data":{"access_token":"[masked]","expires_in":3600}}');
    expect(JSON.stringify(r)).not.toContain('Bearer abc');
  });

  it('stores U+FFFD in place of U+0000 in every string of the record', async () => {
    const http = client(
      { system: 'sap', level: 'PAYLOAD', maskedBodyFields: ['access_token'] },
      async (config) =>
        respond(config, 200, 'reply\u0000text', {
          'content-type': 'text/plain',
        }),
    );

    await inContext(() =>
      firstValueFrom(
        http.post('http://sap/x\u0000y', 'body\u0000text', {
          headers: { 'Content-Type': 'text/plain' },
        }),
      ),
    );

    const [r] = recorded;
    expect(JSON.stringify(r)).not.toContain('\\u0000');
    expect(r!.requestBody).toBe('body\uFFFDtext');
    expect(r!.responseBody).toBe('reply\uFFFDtext');
    expect(r!.url).toContain('x\uFFFDy');
  });

  it('masks a JSON string posted without a Content-Type by key', async () => {
    const http = client(
      { system: 'sap', level: 'PAYLOAD', maskedBodyFields: ['access_token'] },
      async (config) => respond(config, 200, {}),
    );

    await inContext(() =>
      firstValueFrom(http.post('http://sap/token', '{"access_token":"leak-me"}')),
    );

    expect(recorded[0]).toMatchObject({ requestBody: '{"access_token":"[masked]"}' });
    expect(JSON.stringify(recorded[0])).not.toContain('leak-me');
  });

  it('omits an XML string posted without a Content-Type when it names a declared field', async () => {
    const http = client(
      { system: 'sap', level: 'PAYLOAD', maskedBodyFields: ['access_token'] },
      async (config) => respond(config, 200, {}),
    );

    await inContext(() =>
      firstValueFrom(http.post('http://sap/token', '<r><access_token>leak-me</access_token></r>')),
    );

    expect(recorded[0]).toMatchObject({ requestBody: null, requestBodyTruncated: true });
    expect(JSON.stringify(recorded[0])).not.toContain('leak-me');
  });

  it('stores a JSON string posted without a Content-Type as received when it names no declared field', async () => {
    const http = client(
      { system: 'sap', level: 'PAYLOAD', maskedBodyFields: ['access_token'] },
      async (config) => respond(config, 200, {}),
    );

    await inContext(() => firstValueFrom(http.post('http://sap/token', '{"a":1}')));

    expect(recorded[0]!.requestBody).toBe('{"a":1}');
  });

  it('stores startedAt as the instant the call started, not the instant it finished', async () => {
    const http = client({ system: 'sap', level: 'METADATA' }, async (config) => {
      await new Promise((resolve) => setTimeout(resolve, 40));
      return respond(config, 200, {});
    });
    const before = Date.now();

    await inContext(() => firstValueFrom(http.get('http://sap/x')));

    const started = new Date(recorded[0]!.startedAt).getTime();
    expect(started).toBeGreaterThanOrEqual(before);
    expect(started).toBeLessThan(before + 30);
    expect(recorded[0]!.durationMs).toBeGreaterThanOrEqual(35);
  });

  it('classifies an already-parsed object body as JSON whatever the response header says', async () => {
    const http = client(
      { system: 'sap', level: 'PAYLOAD', maskedBodyFields: ['access_token'] },
      async (config) =>
        respond(
          config,
          200,
          { access_token: 'leak-me', ok: true },
          { 'content-type': 'text/html' },
        ),
    );

    await inContext(() => firstValueFrom(http.get('http://sap/token')));

    expect(recorded[0]!.responseBody).toBe('{"access_token":"[masked]","ok":true}');
  });

  it('omits a response body that cannot be masked by key and names a declared field', async () => {
    const http = client(
      { system: 'sap', level: 'PAYLOAD', maskedBodyFields: ['access_token'] },
      async (config) =>
        respond(config, 200, '<r><access_token>leak-me</access_token></r>', {
          'content-type': 'text/xml',
        }),
    );

    await inContext(() => firstValueFrom(http.get('http://sap/token')));

    expect(recorded[0]).toMatchObject({ responseBody: null, responseBodyTruncated: true });
    expect(recorded[0]!.responseBodySize).toBeGreaterThan(0);
    expect(JSON.stringify(recorded[0])).not.toContain('leak-me');
  });

  it('never stores an `auth` credential passed through the axios option', async () => {
    const http = client({ system: 'sap', level: 'PAYLOAD' }, async (config) =>
      respond(config, 200, {}),
    );

    await inContext(() =>
      firstValueFrom(
        http.get('http://sap/token', { auth: { username: 'client-id', password: 'p4ssw0rd' } }),
      ),
    );

    const stored = JSON.stringify(recorded[0]);
    expect(stored).not.toContain('p4ssw0rd');
    expect(stored).not.toContain(Buffer.from('client-id:p4ssw0rd').toString('base64'));
  });

  it('honours a per-request httpsAgent', async () => {
    const agent = new Agent({ rejectUnauthorized: false });
    let seen: unknown;
    const http = client({ system: 'sap', level: 'METADATA' }, async (config) => {
      seen = config.httpsAgent;
      return respond(config, 200, {});
    });

    await inContext(() => firstValueFrom(http.get('https://sap/x', { httpsAgent: agent })));

    expect(seen).toBe(agent);
  });

  it('records a status-less failure with a null status and the error, and re-throws the same error', async () => {
    let thrown: AxiosError | undefined;
    const http = client({ system: 'sap', level: 'METADATA' }, async (config) => {
      thrown = new AxiosError('connect ECONNREFUSED', 'ECONNREFUSED', config);
      throw thrown;
    });

    const caught = await inContext(() =>
      firstValueFrom(http.get('http://sap/x')).catch((e: unknown) => e),
    );

    expect(caught).toBe(thrown);
    expect(recorded[0]!.status).toBeNull();
    expect(recorded[0]!.error).toContain('ECONNREFUSED');
    expect(recorded[0]!.error).toContain('connect ECONNREFUSED');
  });

  it('records an error status with its response body and re-throws the same AxiosError', async () => {
    let thrown: AxiosError | undefined;
    const http = client({ system: 'sap', level: 'PAYLOAD' }, async (config) => {
      thrown = new AxiosError(
        'Request failed with status code 500',
        'ERR_BAD_RESPONSE',
        config,
        {},
        respond(config, 500, { fault: 'boom' }),
      );
      throw thrown;
    });

    const caught = await inContext(() =>
      firstValueFrom(http.get('http://sap/x')).catch((e: unknown) => e),
    );

    expect(caught).toBe(thrown);
    expect(recorded[0]).toMatchObject({ status: 500, responseBody: '{"fault":"boom"}' });
    expect(recorded[0]!.error).toContain('ERR_BAD_RESPONSE');
  });

  it('reads the identity from the open request context', async () => {
    const http = client({ system: 'sap', level: 'METADATA' }, async (config) =>
      respond(config, 200, {}),
    );

    await inContext(() => firstValueFrom(http.get('http://sap/x')));

    expect(recorded[0]).toMatchObject({
      actorKind: AuditingHttpCommunicationActorKindEnum.ACCOUNT,
      actorId: 'account-1',
      impersonatedBy: null,
      tenantIds: ['t1'],
      correlationId: 'c1',
      businessKey: null,
    });
  });

  it('with no request context the call succeeds, nothing is recorded and one warn names the system', async () => {
    const http = client({ system: 'northwind', level: 'PAYLOAD' }, async (config) =>
      respond(config, 200, { ok: 1 }),
    );

    const response = await firstValueFrom(http.get('http://northwind/x'));

    expect(response.data).toEqual({ ok: 1 });
    expect(record).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]![0])).toContain("'northwind'");
  });

  it('a throw inside the capture is logged and never reaches the caller', async () => {
    record.mockImplementation(() => {
      throw new Error('capture exploded');
    });
    const http = client({ system: 'sap', level: 'PAYLOAD' }, async (config) =>
      respond(config, 200, { ok: true }),
    );

    const response = await inContext(() => firstValueFrom(http.get('http://sap/x')));

    expect(response.data).toEqual({ ok: true });
    expect(error).toHaveBeenCalled();
    expect(String(error.mock.calls[0]![0])).toContain('capture exploded');
  });

  it('a throw inside the capture does not hide the original error of a failed call', async () => {
    record.mockImplementation(() => {
      throw new Error('capture exploded');
    });
    let thrown: AxiosError | undefined;
    const http = client({ system: 'sap', level: 'METADATA' }, async (config) => {
      thrown = new AxiosError('nope', 'ECONNRESET', config);
      throw thrown;
    });

    const caught = await inContext(() =>
      firstValueFrom(http.get('http://sap/x')).catch((e: unknown) => e),
    );

    expect(caught).toBe(thrown);
  });

  it('the caller gets the response before the record is built', async () => {
    const http = client({ system: 'sap', level: 'PAYLOAD' }, async (config) =>
      respond(config, 200, { ok: true }),
    );

    const response = await RequestContext.run(identity, () =>
      firstValueFrom(http.get('http://sap/x')),
    );

    expect(response.data).toEqual({ ok: true });
    expect(recorded).toHaveLength(0);
    await flush();
    expect(recorded).toHaveLength(1);
  });

  it('the caller of a failed call gets the error before the record is built', async () => {
    const http = client({ system: 'sap', level: 'METADATA' }, async (config) => {
      throw new AxiosError('nope', 'ECONNRESET', config);
    });

    await RequestContext.run(identity, () =>
      firstValueFrom(http.get('http://sap/x')).catch(() => undefined),
    );

    expect(recorded).toHaveLength(0);
    await flush();
    expect(recorded).toHaveLength(1);
  });

  it('measures the duration up to the response, not up to the detached capture', async () => {
    const http = client({ system: 'sap', level: 'METADATA' }, async (config) =>
      respond(config, 200, {}),
    );

    await RequestContext.run(identity, () => firstValueFrom(http.get('http://sap/x')));
    const busyUntil = performance.now() + 60;
    while (performance.now() < busyUntil);
    await flush();

    expect(recorded[0]!.durationMs).toBeLessThan(50);
  });

  it('never serializes an already-parsed body announced above the ceiling', async () => {
    const announced = BODY_CAPTURE_CEILING_BYTES + 1;
    const parsed = { rows: [1, 2, 3] };
    const stringify = vi.spyOn(JSON, 'stringify');
    const http = client({ system: 'sap', level: 'PAYLOAD' }, async (config) =>
      respond(config, 200, parsed, {
        'content-type': 'application/json',
        'content-length': String(announced),
      }),
    );

    await inContext(() => firstValueFrom(http.get('http://sap/x')));

    expect(stringify.mock.calls.some(([value]) => value === parsed)).toBe(false);
    expect(recorded[0]).toMatchObject({
      responseBody: null,
      responseBodySize: announced,
      responseBodyTruncated: true,
    });
    stringify.mockRestore();
  });

  it('rejects an invalid declaration when the client is created', () => {
    expect(() => monitor.createHttpService({ system: 'SAP', level: 'PAYLOAD' })).toThrow(/'SAP'/);
  });
});
