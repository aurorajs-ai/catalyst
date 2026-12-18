import { AuditingHttpCommunicationCaptureLevelEnum } from '@api/graphql.js';
import type { AuditingHttpCommunicationRecord } from '@app/auditing/http-communication/index.js';
import { BODY_CAPTURE_CEILING_BYTES } from '@app/auditing/http-communication/index.js';
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from '@aurorajs.dev/core-back';
import { Logger } from '@nestjs/common';
import type { Mock } from 'vitest';
import { AuditingHttpMonitorAdapter } from './auditing-http-monitor.adapter.js';

const identity = {
  actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.SYSTEM, id: 'job' },
  impersonatedBy: null,
  tenants: [],
  correlationId: 'c1',
};

const inContext = <T>(fn: () => T): T => RequestContext.run(identity, fn);
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

describe('AuditingHttpMonitorAdapter — fetch capture', () => {
  let recorded: AuditingHttpCommunicationRecord[];
  let monitor: AuditingHttpMonitorAdapter;
  let fakeFetch: Mock;
  const realFetch = globalThis.fetch;

  beforeEach(() => {
    recorded = [];
    monitor = new AuditingHttpMonitorAdapter({
      record: (r: AuditingHttpCommunicationRecord) => recorded.push(r),
    } as never);
    fakeFetch = vi.fn();
    globalThis.fetch = fakeFetch as never;
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json', ...headers },
    });

  it('returns the original Response, unconsumed, before the capture reads its clone', async () => {
    const original = json({ a: 1 });
    fakeFetch.mockResolvedValue(original);
    const monitored = monitor.createFetch({ system: 'anthropic', level: 'PAYLOAD' });

    const response = await inContext(() => monitored('https://api/x'));

    expect(response).toBe(original);
    expect(response.bodyUsed).toBe(false);
    await expect(response.json()).resolves.toEqual({ a: 1 });
  });

  it('records a PAYLOAD call: request body, response body, headers, sizes and identity', async () => {
    fakeFetch.mockResolvedValue(
      json({ id: 'msg', access_token: 'zzz' }, 200, { 'set-cookie': 'a=b' }),
    );
    const monitored = monitor.createFetch({
      system: 'anthropic',
      level: 'PAYLOAD',
      maskedBodyFields: ['access_token'],
    });

    await inContext(() =>
      monitored('https://api/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': 'sk-secret', 'content-type': 'application/json' },
        body: '{"prompt":"hi"}',
      }),
    );
    await settle();

    expect(recorded).toHaveLength(1);
    const [r] = recorded;
    expect(r).toMatchObject({
      system: 'anthropic',
      captureLevel: AuditingHttpCommunicationCaptureLevelEnum.PAYLOAD,
      method: 'POST',
      url: 'https://api/v1/messages',
      status: 200,
      requestBody: '{"prompt":"hi"}',
      requestBodySize: 15,
      responseBody: '{"id":"msg","access_token":"[masked]"}',
      actorId: 'job',
      correlationId: 'c1',
    });
    expect(r!.requestHeaders).toMatchObject({ 'x-api-key': '[masked]' });
    expect(r!.responseHeaders).toMatchObject({ 'set-cookie': '[masked]' });
    expect(JSON.stringify(r)).not.toContain('sk-secret');
  });

  it('defaults the method to GET and takes it from a Request input', async () => {
    fakeFetch.mockResolvedValue(json({}));
    const monitored = monitor.createFetch({ system: 'google', level: 'METADATA' });

    await inContext(() => monitored('https://g/x'));
    await inContext(() => monitored(new Request('https://g/y', { method: 'DELETE' })));

    expect(recorded.map((r) => [r.method, r.url])).toEqual([
      ['GET', 'https://g/x'],
      ['DELETE', 'https://g/y'],
    ]);
  });

  it('re-throws a rejection unchanged and records a null status with the error', async () => {
    const failure = new TypeError('fetch failed');
    fakeFetch.mockRejectedValue(failure);
    const monitored = monitor.createFetch({ system: 'anthropic', level: 'PAYLOAD' });

    const caught = await inContext(() => monitored('https://api/x').catch((e: unknown) => e));

    expect(caught).toBe(failure);
    expect(recorded[0]!.status).toBeNull();
    expect(recorded[0]!.error).toContain('TypeError');
    expect(recorded[0]!.error).toContain('fetch failed');
  });

  it.each([
    [
      'URLSearchParams',
      new URLSearchParams({ a: '1', client_secret: 's3' }),
      'a=1&client_secret=%5Bmasked%5D',
    ],
    ['a string', 'plain text', 'plain text'],
    ['bytes', new TextEncoder().encode('{"client_secret":"s3"}'), '{"client_secret":"[masked]"}'],
  ])('captures a %s request body', async (label, body, expected) => {
    fakeFetch.mockResolvedValue(json({}));
    const monitored = monitor.createFetch({
      system: 'microsoft-graph',
      level: 'PAYLOAD',
      maskedBodyFields: ['client_secret'],
    });
    const contentType =
      label === 'URLSearchParams'
        ? 'application/x-www-form-urlencoded'
        : label === 'bytes'
          ? 'application/json'
          : 'text/plain';

    await inContext(() =>
      monitored('https://m/token', {
        method: 'POST',
        headers: { 'content-type': contentType },
        body,
      }),
    );
    await settle();

    expect(recorded[0]!.requestBody).toBe(expected);
  });

  it('does not read a FormData or stream request body', async () => {
    fakeFetch.mockResolvedValue(json({}));
    const monitored = monitor.createFetch({ system: 'openai-compatible', level: 'PAYLOAD' });
    const form = new FormData();
    form.append('file', 'x');

    await inContext(() => monitored('https://o/x', { method: 'POST', body: form }));
    await settle();

    expect(recorded[0]!.requestBody).toBeNull();
    expect(recorded[0]!.requestBodySize).toBeNull();
  });

  it('stores only the size of a binary response', async () => {
    fakeFetch.mockResolvedValue(
      new Response(new Uint8Array(300_000), { headers: { 'content-type': 'application/pdf' } }),
    );
    const monitored = monitor.createFetch({ system: 'microsoft-graph', level: 'PAYLOAD' });

    await inContext(() => monitored('https://m/attachment'));
    await settle();

    expect(recorded[0]).toMatchObject({
      responseBody: null,
      responseBodySize: 300_000,
      responseBodyTruncated: false,
    });
  });

  it('captures an event stream until it ends, and the duration covers the stream', async () => {
    const encoder = new TextEncoder();
    let controller!: ReadableStreamDefaultController<Uint8Array>;
    const stream = new ReadableStream<Uint8Array>({ start: (c) => (controller = c) });
    fakeFetch.mockResolvedValue(
      new Response(stream, { headers: { 'content-type': 'text/event-stream' } }),
    );
    const monitored = monitor.createFetch({ system: 'anthropic', level: 'PAYLOAD' });

    const response = await inContext(() => monitored('https://api/stream'));
    const reading = response.text();
    controller.enqueue(encoder.encode('data: one\n\n'));
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(recorded).toHaveLength(0);
    controller.enqueue(encoder.encode('data: two\n\n'));
    controller.close();
    await reading;
    await settle();

    expect(recorded).toHaveLength(1);
    expect(recorded[0]!.responseBody).toBe('data: one\n\ndata: two\n\n');
    expect(recorded[0]!.durationMs).toBeGreaterThanOrEqual(30);
  });

  it('stops reading and cancels its branch once a text body passes the ceiling, while the caller still reads it all', async () => {
    const chunk = new Uint8Array(1024 * 1024).fill(97);
    const TOTAL_CHUNKS = 20;
    let sent = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (sent++ < TOTAL_CHUNKS) controller.enqueue(chunk);
        else controller.close();
      },
    });
    fakeFetch.mockResolvedValue(
      new Response(stream, { headers: { 'content-type': 'text/plain' } }),
    );
    const monitored = monitor.createFetch({ system: 'anthropic', level: 'PAYLOAD' });
    const cancel = vi.spyOn(ReadableStreamDefaultReader.prototype, 'cancel');

    const response = await inContext(() => monitored('https://api/huge'));
    const callerBytes = (await response.arrayBuffer()).byteLength;
    await settle();

    expect(callerBytes).toBe(TOTAL_CHUNKS * chunk.byteLength);
    expect(cancel).toHaveBeenCalled();
    expect(recorded[0]).toMatchObject({ responseBody: null, responseBodyTruncated: true });
    expect(recorded[0]!.responseBodySize).toBeGreaterThan(BODY_CAPTURE_CEILING_BYTES);
    expect(recorded[0]!.responseBodySize).toBeLessThan(
      BODY_CAPTURE_CEILING_BYTES + 2 * chunk.byteLength,
    );
  });

  it('still writes the record when the caller never reads an oversized body', async () => {
    const chunk = new Uint8Array(1024 * 1024).fill(97);
    let sent = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (sent++ < 12) controller.enqueue(chunk);
        else controller.close();
      },
    });
    fakeFetch.mockResolvedValue(
      new Response(stream, { headers: { 'content-type': 'text/plain' } }),
    );
    const monitored = monitor.createFetch({ system: 'anthropic', level: 'PAYLOAD' });

    await inContext(() => monitored('https://api/huge'));
    await settle();

    expect(recorded).toHaveLength(1);
    expect(recorded[0]).toMatchObject({ responseBody: null, responseBodyTruncated: true });
  });

  it('uses Content-Length as the size of an oversized body when the server announced it', async () => {
    const chunk = new Uint8Array(1024 * 1024).fill(97);
    let sent = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (sent++ < 12) controller.enqueue(chunk);
        else controller.close();
      },
    });
    fakeFetch.mockResolvedValue(
      new Response(stream, {
        headers: { 'content-type': 'text/plain', 'content-length': String(12 * chunk.byteLength) },
      }),
    );
    const monitored = monitor.createFetch({ system: 'anthropic', level: 'PAYLOAD' });

    const response = await inContext(() => monitored('https://api/huge'));
    await response.arrayBuffer();
    await settle();

    expect(recorded[0]!.responseBodySize).toBe(12 * chunk.byteLength);
    expect(recorded[0]!.responseBodyTruncated).toBe(true);
  });

  it('truncates a large response and keeps its original size', async () => {
    fakeFetch.mockResolvedValue(json({ blob: 'x'.repeat(200_000) }));
    const monitored = monitor.createFetch({ system: 'anthropic', level: 'PAYLOAD' });

    await inContext(() => monitored('https://api/big'));
    await settle();

    expect(recorded[0]!.responseBodySize).toBe(
      Buffer.byteLength(JSON.stringify({ blob: 'x'.repeat(200_000) })),
    );
    expect(Buffer.byteLength(recorded[0]!.responseBody as string)).toBeLessThanOrEqual(65_536);
    expect(recorded[0]!.responseBodyTruncated).toBe(true);
  });

  it('at METADATA level makes no clone and stores no headers or bodies', async () => {
    const original = json({ a: 1 });
    const clone = vi.spyOn(original, 'clone');
    fakeFetch.mockResolvedValue(original);
    const monitored = monitor.createFetch({ system: 'google', level: 'METADATA' });

    await inContext(() => monitored('https://g/token', { method: 'POST', body: 'grant=x' }));
    await settle();

    expect(clone).not.toHaveBeenCalled();
    expect(recorded[0]).toMatchObject({
      status: 200,
      requestHeaders: null,
      responseHeaders: null,
      requestBody: null,
      responseBody: null,
    });
  });

  it('with no request context the call succeeds and nothing is recorded', async () => {
    fakeFetch.mockResolvedValue(json({ ok: 1 }));
    const monitored = monitor.createFetch({ system: 'northwind', level: 'PAYLOAD' });

    const response = await monitored('https://l/x');

    await expect(response.json()).resolves.toEqual({ ok: 1 });
    expect(recorded).toHaveLength(0);
    expect(Logger.prototype.warn).toHaveBeenCalledTimes(1);
  });

  it('a throw inside the capture never reaches the caller', async () => {
    const monitorThrowing = new AuditingHttpMonitorAdapter({
      record: () => {
        throw new Error('capture exploded');
      },
    } as never);
    fakeFetch.mockResolvedValue(json({ ok: 1 }));
    const monitored = monitorThrowing.createFetch({ system: 'anthropic', level: 'PAYLOAD' });

    const response = await inContext(() => monitored('https://api/x'));
    await settle();

    await expect(response.json()).resolves.toEqual({ ok: 1 });
    expect(Logger.prototype.error).toHaveBeenCalled();
  });
});
