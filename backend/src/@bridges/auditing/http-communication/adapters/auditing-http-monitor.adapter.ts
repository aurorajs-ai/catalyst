import {
  AuditingHttpCommunicationRecorder,
  BODY_CAPTURE_CEILING_BYTES,
  classifyBody,
  normalizeHeaders,
} from '@app/auditing/http-communication/index.js';
import {
  assertHttpMonitorDeclaration,
  type HttpMonitor,
  type HttpMonitorDeclaration,
} from '@aurora/modules/http-monitor/index.js';
import { RequestContext, RequestContextNotOpenError } from '@aurorajs.dev/core-back';
import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import axios, {
  isAxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { AsyncLocalStorage } from 'node:async_hooks';
import {
  buildHttpCommunicationRecord,
  type CapturedBody,
  type CaptureSeed,
} from './http-communication-record.function.js';

const BUSINESS_KEY_MAX_LENGTH = 255;

/** Where the request interceptor leaves the seed for the response side, private to this module. */
const SEED = Symbol('http-monitor-seed');

type SeedCarrier = Record<symbol, CaptureSeed | undefined>;

const TEXT_DECODER = new TextDecoder();

function isBytes(value: unknown): value is Uint8Array | ArrayBuffer {
  return value instanceof Uint8Array || value instanceof ArrayBuffer;
}

/**
 * Turns a body the capture holds in memory into what `processBody` needs. Streams, `FormData` and
 * `Blob` are not read: reading would consume them for the real caller. An empty body is no body.
 */
function toCapturedBody(
  data: unknown,
  contentType: string | undefined,
  announcedLength?: string,
): CapturedBody | null {
  if (data === undefined || data === null || data === '') return null;

  if (typeof data === 'string') {
    return { contentType, text: data, byteLength: Buffer.byteLength(data) };
  }
  if (data instanceof URLSearchParams) {
    const text = data.toString();
    return {
      contentType: contentType ?? 'application/x-www-form-urlencoded',
      text,
      byteLength: Buffer.byteLength(text),
    };
  }
  if (isBytes(data)) {
    const bytes = data instanceof ArrayBuffer ? new Uint8Array(data) : data;
    const readable =
      contentType !== undefined &&
      classifyBody(contentType) !== 'binary' &&
      bytes.byteLength <= BODY_CAPTURE_CEILING_BYTES;
    return {
      contentType,
      text: readable ? TEXT_DECODER.decode(bytes) : undefined,
      byteLength: bytes.byteLength,
    };
  }
  if (
    typeof data === 'object' &&
    !('pipe' in data) &&
    !(data instanceof FormData) &&
    !(data instanceof Blob)
  ) {
    // An announced size above the ceiling is never stored: skip the serialization it would cost.
    const announced = Number(announcedLength);
    if (Number.isSafeInteger(announced) && announced > BODY_CAPTURE_CEILING_BYTES) {
      return { contentType: 'application/json', text: undefined, byteLength: announced };
    }
    // Axios hands back an already-parsed JSON body: the size is that of this re-serialization.
    const text = JSON.stringify(data);
    return {
      contentType: 'application/json',
      text,
      byteLength: Buffer.byteLength(text),
    };
  }
  if (typeof data === 'number' || typeof data === 'boolean') {
    const text = JSON.stringify(data);
    return { contentType: 'application/json', text, byteLength: text.length };
  }
  return null;
}

function failureMessage(error: unknown): string {
  if (isAxiosError(error)) return `${error.code ?? error.name}: ${error.message}`;
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  return String(error);
}

function urlOf(input: Parameters<typeof fetch>[0]): string {
  if (typeof input === 'string') return input;
  return input instanceof URL ? input.href : input.url;
}

/**
 * The HTTP monitor: hands each integration a client that records its calls (D1). Capture runs in
 * guarded blocks and hands a finished record to the recorder without awaiting it, so a capture
 * failure never reaches the real call and the call never waits for the log.
 *
 * @rule BR-AUDITING-HTTP-COMMUNICATION-001 — only a declared client is recorded, at its declared level.
 * @rule BR-AUDITING-HTTP-COMMUNICATION-003 — capture never breaks or delays the real call.
 */
@Injectable()
export class AuditingHttpMonitorAdapter implements HttpMonitor {
  private readonly logger = new Logger(AuditingHttpMonitorAdapter.name);
  private readonly businessKey = new AsyncLocalStorage<string>();

  constructor(private readonly recorder: AuditingHttpCommunicationRecorder) {}

  withBusinessKey<T>(key: string, fn: () => T): T {
    if (typeof key !== 'string' || key.length === 0 || key.length > BUSINESS_KEY_MAX_LENGTH) {
      throw new Error(
        `The business key must be a string of 1 to ${BUSINESS_KEY_MAX_LENGTH} characters`,
      );
    }
    return this.businessKey.run(key, fn);
  }

  createHttpService(declaration: HttpMonitorDeclaration): HttpService {
    assertHttpMonitorDeclaration(declaration);
    const instance = axios.create();

    instance.interceptors.request.use((config) => {
      this.guard(declaration, () => {
        (config as unknown as SeedCarrier)[SEED] = this.begin(declaration);
      });
      return config;
    });
    instance.interceptors.response.use(
      (response) => {
        const endedAtMs = performance.now();
        this.detach(declaration, () =>
          this.captureAxios(instance, declaration, response.config, response, endedAtMs),
        );
        return response;
      },
      (error: unknown) => {
        const endedAtMs = performance.now();
        this.detach(declaration, () => {
          if (!isAxiosError(error) || !error.config) return;
          this.captureAxios(
            instance,
            declaration,
            error.config,
            error.response,
            endedAtMs,
            failureMessage(error),
          );
        });
        return Promise.reject(error);
      },
    );

    return new HttpService(instance);
  }

  createFetch(declaration: HttpMonitorDeclaration): typeof fetch {
    assertHttpMonitorDeclaration(declaration);

    return async (input, init) => {
      const seed = this.guardValue(declaration, () => this.begin(declaration));
      if (!seed) return globalThis.fetch(input, init);

      const method = (
        init?.method ?? (input instanceof Request ? input.method : 'GET')
      ).toUpperCase();
      const url = urlOf(input);
      const requestHeaders = new Headers(
        init?.headers ?? (input instanceof Request ? input.headers : undefined),
      );
      const isPayload = declaration.level === 'PAYLOAD';
      const requestBody = isPayload
        ? (this.guardValue(declaration, () =>
            toCapturedBody(init?.body, requestHeaders.get('content-type') ?? undefined),
          ) ?? null)
        : null;
      const base = { method, url, requestHeaders, requestBody };

      let response: Response;
      try {
        response = await globalThis.fetch(input, init);
      } catch (error) {
        this.guard(declaration, () =>
          this.write(declaration, seed, {
            ...base,
            status: null,
            error: failureMessage(error),
            responseHeaders: null,
            responseBody: null,
          }),
        );
        throw error;
      }

      if (isPayload) {
        const branch = this.guardValue(declaration, () => response.clone());
        if (branch) void this.captureFetchResponse(declaration, seed, base, response, branch);
      } else {
        this.guard(declaration, () =>
          this.write(declaration, seed, {
            ...base,
            status: response.status,
            error: null,
            responseHeaders: null,
            responseBody: null,
          }),
        );
      }
      return response;
    };
  }

  /** The identity is read when the call starts, in the caller's async chain. */
  private begin(declaration: HttpMonitorDeclaration): CaptureSeed | undefined {
    try {
      return {
        identity: {
          actorKind: RequestContext.actor?.kind ?? null,
          actorId: RequestContext.actor?.id ?? null,
          impersonatedBy: RequestContext.impersonatedBy,
          tenantIds: [...RequestContext.tenants],
          correlationId: RequestContext.correlationId,
        },
        businessKey: this.businessKey.getStore() ?? null,
        startedAtMs: performance.now(),
        startedAtIso: new Date().toISOString(),
      };
    } catch (error) {
      if (!(error instanceof RequestContextNotOpenError)) throw error;
      this.logger.warn(
        `HTTP call of system '${declaration.system}' not recorded: no request context open`,
      );
      return undefined;
    }
  }

  private captureAxios(
    instance: AxiosInstance,
    declaration: HttpMonitorDeclaration,
    config: InternalAxiosRequestConfig,
    response: AxiosResponse | undefined,
    endedAtMs: number,
    error: string | null = null,
  ): void {
    const seed = (config as unknown as SeedCarrier)[SEED];
    if (!seed) return;

    const requestHeaders = normalizeHeaders(config.headers);
    const responseHeaders = response?.headers ?? null;
    const isStream = config.responseType === 'stream';
    this.write(declaration, seed, {
      method: config.method ?? 'get',
      url: instance.getUri(config),
      status: response?.status ?? null,
      error,
      requestHeaders,
      responseHeaders,
      requestBody:
        declaration.level === 'PAYLOAD'
          ? toCapturedBody(
              config.data,
              requestHeaders['content-type'],
              requestHeaders['content-length'],
            )
          : null,
      responseBody:
        declaration.level === 'PAYLOAD' && response && !isStream
          ? toCapturedBody(
              response.data,
              normalizeHeaders(responseHeaders)['content-type'],
              normalizeHeaders(responseHeaders)['content-length'],
            )
          : null,
      endedAtMs,
    });
  }

  /** Detached from the caller: reads the clone until the body ends, so the duration covers a stream. */
  private async captureFetchResponse(
    declaration: HttpMonitorDeclaration,
    seed: CaptureSeed,
    base: {
      method: string;
      url: string;
      requestHeaders: unknown;
      requestBody: CapturedBody | null;
    },
    response: Response,
    branch: Response,
  ): Promise<void> {
    let responseBody: CapturedBody | null = null;
    let error: string | null = null;
    try {
      responseBody = await this.readBody(branch, response.headers.get('content-type') ?? undefined);
    } catch (readError) {
      error = failureMessage(readError);
    }
    this.guard(declaration, () =>
      this.write(declaration, seed, {
        ...base,
        status: response.status,
        error,
        responseHeaders: response.headers,
        responseBody,
      }),
    );
  }

  /**
   * Counts every chunk and keeps them only for a text body under the ceiling. Past the ceiling a text
   * body is never stored, so the branch is cancelled: an unread tee branch would otherwise buffer
   * the whole body for as long as the caller takes to consume it. The size is then the announced
   * Content-Length when there is one, else the bytes read so far (a lower bound). A binary body is
   * read to the end, since it keeps nothing and its exact size is the record.
   */
  private async readBody(
    response: Response,
    contentType: string | undefined,
  ): Promise<CapturedBody | null> {
    if (!response.body) return null;

    const keep = classifyBody(contentType) !== 'binary';
    const chunks: Uint8Array[] = [];
    let byteLength = 0;
    let overflowed = false;
    const reader = response.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      byteLength += value.byteLength;
      if (!keep) continue;
      if (byteLength > BODY_CAPTURE_CEILING_BYTES) {
        overflowed = true;
        chunks.length = 0;
        void reader.cancel().catch(() => undefined);
        break;
      }
      chunks.push(value);
    }
    if (byteLength === 0) return null;

    const announced = Number(response.headers.get('content-length'));
    return {
      contentType,
      text: keep && !overflowed ? TEXT_DECODER.decode(Buffer.concat(chunks)) : undefined,
      byteLength:
        overflowed && Number.isSafeInteger(announced)
          ? Math.max(byteLength, announced)
          : byteLength,
    };
  }

  private write(
    declaration: HttpMonitorDeclaration,
    seed: CaptureSeed,
    call: Parameters<typeof buildHttpCommunicationRecord>[2],
  ): void {
    this.recorder.record(buildHttpCommunicationRecord(declaration, seed, call));
  }

  /** Runs the capture after the caller got its result: serializing and masking never delay it. */
  private detach(declaration: HttpMonitorDeclaration, fn: () => void): void {
    setImmediate(() => this.guard(declaration, fn));
  }

  private guard(declaration: HttpMonitorDeclaration, fn: () => void): void {
    this.guardValue(declaration, fn);
  }

  /** The one place a capture failure is swallowed: logged, never thrown into the real call. */
  private guardValue<T>(declaration: HttpMonitorDeclaration, fn: () => T): T | undefined {
    try {
      return fn();
    } catch (error) {
      this.logger.error(
        `HTTP capture failed for system '${declaration.system}': ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return undefined;
    }
  }
}
