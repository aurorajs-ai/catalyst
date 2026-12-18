import {
  AUDITING_HTTP_MONITOR,
  type HttpMonitor,
} from '@bridges/auditing/http-communication/index.js';
import type { SapFetchSpec } from '@bridges/sap-integration/sap-event/index.js';
import type { HttpService } from '@nestjs/axios';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Agent as HttpsAgent } from 'node:https';
import { firstValueFrom } from 'rxjs';
import { SAP_CONNECTION_PORT, type SapConnectionPort } from '../ports/sap-connection.port.js';
import { SAP_HTTP_MONITOR_DECLARATION } from '../sap-http-monitor.declaration.js';

export class SapODataError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly httpStatus: number,
  ) {
    super(message);
    this.name = 'SapODataError';
  }
}

export class SapThrottleError extends Error {
  constructor(public readonly attempts: number) {
    super(`SAP rate-limit (HTTP 429) exceeded after ${attempts} attempts.`);
    this.name = 'SapThrottleError';
  }
}

function buildV2KeyPredicate(key: Record<string, string>): string {
  return Object.entries(key)
    .map(([k, v]) => `${k}='${encodeURIComponent(String(v).replace(/'/g, "''"))}'`)
    .join(',');
}

function buildV4KeyPredicate(key: Record<string, string>): string {
  return Object.entries(key)
    .map(([k, v]) => `${k}='${encodeURIComponent(String(v).replace(/'/g, "''"))}'`)
    .join(',');
}

function buildODataUrl(baseUrl: string, spec: SapFetchSpec): string {
  const version = spec.odataVersion ?? 'v2';
  const keyPredicate =
    version === 'v2' ? buildV2KeyPredicate(spec.key) : buildV4KeyPredicate(spec.key);
  const entityUrl = `${baseUrl}/${spec.service}/${spec.entitySet}(${keyPredicate})`;

  const parts: string[] = [];

  if (version === 'v2') {
    parts.push('$format=json');
  }

  if (spec.expand && spec.expand.length > 0) {
    parts.push(`$expand=${spec.expand.map(encodeURIComponent).join('%2C')}`);
  }

  if (spec.select && spec.select.length > 0) {
    parts.push(`$select=${spec.select.map(encodeURIComponent).join('%2C')}`);
  }

  return parts.length > 0 ? `${entityUrl}?${parts.join('&')}` : entityUrl;
}

interface ODataV2ErrorBody {
  error?: {
    code?: string;
    message?: { value?: string } | string;
  };
}

interface ODataV4ErrorBody {
  error?: {
    code?: string;
    message?: string;
  };
}

function normalizeODataError(error: unknown, httpStatus: number): never {
  const body = (error as { response?: { data?: unknown } }).response?.data;

  if (body && typeof body === 'object') {
    const v2Body = body as ODataV2ErrorBody;
    const v4Body = body as ODataV4ErrorBody;
    const code = v2Body.error?.code ?? v4Body.error?.code ?? 'UNKNOWN';

    const v2Msg =
      typeof v2Body.error?.message === 'object' ? v2Body.error.message.value : undefined;

    const v4Msg = typeof v4Body.error?.message === 'string' ? v4Body.error.message : undefined;
    const message = v2Msg ?? v4Msg;

    if (message) {
      throw new SapODataError(message, code, httpStatus);
    }
  }

  throw error;
}

// ─── Collection fetch types and helpers ──────────────────────────────────────

/**
 * Specification for fetching an OData COLLECTION (not a single entity by key).
 * Used by fetchCollection() — see its JSDoc for the URL-encoding rationale.
 */
export interface SapCollectionSpec {
  /** OData service name (e.g. "API_BUSINESS_PARTNER"). */
  service: string;
  /** OData entity set name (e.g. "A_BusinessPartner"). */
  entitySet: string;
  /** Max records per page ($top). */
  top?: number;
  /** Offset for pagination ($skip). */
  skip?: number;
  /** Navigation properties to expand. */
  expand?: string[];
  /** Raw OData $filter expression; the caller escapes literals, the client percent-encodes it. */
  filter?: string;
  /** Properties for $orderby, in order. */
  orderBy?: string[];
  /** Properties for $select. */
  select?: string[];
  /** OData protocol version — only 'v2' is supported (adds $format=json). */
  odataVersion?: 'v2' | 'v4';
}

/**
 * Builds the OData collection URL with $top/$skip/$expand/$filter/$orderby/$select/$format.
 * Options the spec does not carry are omitted.
 *
 * IMPORTANT: manual string concatenation is used — NOT URLSearchParams — because
 * URLSearchParams percent-encodes '$', turning '$top' into '%24top', which the
 * SAP gateway does not recognise as an OData query option. The single-entity
 * fetch helper (buildODataUrl) learned this first; this function follows the same
 * approach.
 */
function buildODataCollectionUrl(baseUrl: string, spec: SapCollectionSpec): string {
  const entityUrl = `${baseUrl}/${spec.service}/${spec.entitySet}`;
  const parts: string[] = [];

  if (spec.odataVersion !== 'v4') {
    parts.push('$format=json');
  }

  if (spec.top !== undefined) {
    parts.push(`$top=${spec.top}`);
  }

  if (spec.skip !== undefined) {
    parts.push(`$skip=${spec.skip}`);
  }

  if (spec.expand && spec.expand.length > 0) {
    parts.push(`$expand=${spec.expand.map(encodeURIComponent).join('%2C')}`);
  }

  if (spec.filter !== undefined) {
    parts.push(`$filter=${encodeURIComponent(spec.filter)}`);
  }

  if (spec.orderBy && spec.orderBy.length > 0) {
    parts.push(`$orderby=${spec.orderBy.map(encodeURIComponent).join(',')}`);
  }

  if (spec.select && spec.select.length > 0) {
    parts.push(`$select=${spec.select.map(encodeURIComponent).join('%2C')}`);
  }

  return parts.length > 0 ? `${entityUrl}?${parts.join('&')}` : entityUrl;
}

/**
 * Extracts the record array from an OData response envelope.
 *   - V2: data.d.results (SAP standard V2 collection shape)
 *   - V4: data.value
 *   - Anything else throws: a 200 that is not an OData collection (a login page, a proxy
 *     body) must fail the request, not read as an empty page that ends a pass.
 */
function parseCollectionResponse(data: unknown): unknown[] {
  const obj = (data !== null && typeof data === 'object' ? data : {}) as Record<string, unknown>;

  // OData V2 collection envelope: { d: { results: [...] } }
  if (obj['d'] !== null && obj['d'] !== undefined && typeof obj['d'] === 'object') {
    const d = obj['d'] as Record<string, unknown>;
    if (Array.isArray(d['results'])) {
      return d['results'] as unknown[];
    }
  }

  // OData V4 collection envelope: { value: [...] }
  if (Array.isArray(obj['value'])) {
    return obj['value'] as unknown[];
  }

  throw new Error('SAP collection response has neither d.results nor value array');
}

/**
 * Extracts the entity from a single-entity OData response.
 *   - V2: data.d (the `$format=json` envelope)
 *   - V4: the body is the entity itself, returned as is
 */
function parseEntityResponse(data: unknown, odataVersion: 'v2' | 'v4'): unknown {
  if (odataVersion !== 'v2') {
    return data;
  }

  const obj = (data !== null && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const d = obj['d'];
  if (d !== null && d !== undefined && typeof d === 'object') {
    return d;
  }

  return data;
}

class Semaphore {
  private current = 0;
  private readonly queue: Array<() => void> = [];

  constructor(private readonly max: number) {}

  async acquire(): Promise<void> {
    if (this.current < this.max) {
      this.current++;
      return;
    }
    return new Promise((resolve) => this.queue.push(resolve));
  }

  release(): void {
    this.current--;
    const next = this.queue.shift();
    if (next) {
      this.current++;
      next();
    }
  }
}

@Injectable()
export class SapClient {
  private readonly logger = new Logger(SapClient.name);
  private readonly maxRetries: number;
  private readonly backoffBaseMs: number;
  private readonly semaphore: Semaphore;
  /**
   * Opt-in downgrade for an internal/VPN S/4 with an untrusted (self-signed or
   * private-CA) certificate that Node rejects by default.
   *
   * When true: a single HttpsAgent with rejectUnauthorized=false is built ONCE
   * at construction time and attached to every OData GET. The channel stays TLS-
   * encrypted — only certificate identity verification is skipped. This agent is
   * scoped exclusively to SapClient; it does NOT touch global Node TLS, does NOT
   * set NODE_TLS_REJECT_UNAUTHORIZED, and does NOT affect any other HttpService
   * consumer. http:// BASE_URLs are unaffected (axios uses httpAgent for those).
   *
   * Prefer NODE_EXTRA_CA_CERTS (trust the cert) when the certificate is
   * obtainable — that keeps full verification and is more secure.
   */
  private readonly insecureTlsAgent: HttpsAgent | undefined;

  private readonly httpService: HttpService;

  constructor(
    @Inject(AUDITING_HTTP_MONITOR) httpMonitor: HttpMonitor,
    @Inject(SAP_CONNECTION_PORT) private readonly connectionPort: SapConnectionPort,
    private readonly configService: ConfigService,
  ) {
    this.httpService = httpMonitor.createHttpService(SAP_HTTP_MONITOR_DECLARATION);
    this.maxRetries = this.configService.get<number>('SAP_CLIENT_MAX_RETRIES', 3);
    this.backoffBaseMs = this.configService.get<number>('SAP_CLIENT_BACKOFF_BASE_MS', 1000);
    const maxConcurrency = this.configService.get<number>('SAP_CLIENT_MAX_CONCURRENCY', 15);
    this.semaphore = new Semaphore(maxConcurrency);

    const insecureTls =
      this.configService.get<string>('SAP_CONNECTION_INSECURE_TLS', 'false') === 'true';
    this.insecureTlsAgent = insecureTls ? new HttpsAgent({ rejectUnauthorized: false }) : undefined;
  }

  async fetch(spec: SapFetchSpec): Promise<unknown> {
    await this.semaphore.acquire();
    try {
      return await this.fetchWithRetry(spec, 0, false);
    } finally {
      this.semaphore.release();
    }
  }

  /**
   * Fetches an OData COLLECTION (not a single entity by key).
   *
   * Builds the collection URL with $filter/$orderby/$select/$top/$skip/$expand/$format=json (V2 only) using
   * manual string concatenation — NOT URLSearchParams — because URLSearchParams
   * percent-encodes '$', which breaks OData query option parsing on the SAP gateway.
   *
   * Reuses the same auth header, insecure-TLS agent, 429 backoff, and concurrency
   * throttle as fetch(). Returns the raw record array:
   *   - OData V2 envelope: data.d.results (array)
   *   - OData V4 envelope: data.value (array)
   *   - Anything else:     throws (a 200 that is not an OData collection)
   */
  async fetchCollection(spec: SapCollectionSpec): Promise<unknown[]> {
    await this.semaphore.acquire();
    try {
      return await this.fetchCollectionWithRetry(spec, 0, false);
    } finally {
      this.semaphore.release();
    }
  }

  /**
   * F7: on a 401 from the OData GET, call invalidate() on the port and retry once
   * (forces a fresh credential fetch) before normalizing the error. The `retried` flag
   * prevents an infinite invalidate-retry loop.
   * Note: under Basic auth, invalidate() is a no-op; the retry sends the same header
   * and will receive another 401, which is then normalized. Documented in design D5.
   */
  private async fetchWithRetry(
    spec: SapFetchSpec,
    attempt: number,
    retried: boolean,
  ): Promise<unknown> {
    const baseUrl = this.connectionPort.getBaseUrl();
    const url = buildODataUrl(baseUrl, spec);

    const requestConfig = {
      headers: { Authorization: await this.connectionPort.getAuthorizationHeader() },
      ...(this.insecureTlsAgent !== undefined && { httpsAgent: this.insecureTlsAgent }),
    };

    try {
      const { data } = await firstValueFrom(this.httpService.get(url, requestConfig));
      return parseEntityResponse(data, spec.odataVersion ?? 'v2');
    } catch (error) {
      const status = (error as { response?: { status?: number } }).response?.status;

      // F7: on 401, invalidate cached credentials and retry exactly once.
      if (status === 401 && !retried) {
        this.logger.warn('SAP OData 401 — invalidating credentials and retrying once.');
        await this.connectionPort.invalidate();
        return this.fetchWithRetry(spec, attempt, true);
      }

      if (status === 429) {
        if (attempt >= this.maxRetries) {
          throw new SapThrottleError(attempt + 1);
        }
        const backoffMs = this.exponentialBackoffMs(attempt);
        this.logger.warn(`SAP 429 on attempt ${attempt + 1}; retrying in ${backoffMs}ms.`);
        await this.sleep(backoffMs);
        return this.fetchWithRetry(spec, attempt + 1, retried);
      }

      normalizeODataError(error, status ?? 0);
    }
  }

  private async fetchCollectionWithRetry(
    spec: SapCollectionSpec,
    attempt: number,
    retried: boolean,
  ): Promise<unknown[]> {
    const baseUrl = this.connectionPort.getBaseUrl();
    const url = buildODataCollectionUrl(baseUrl, spec);

    const requestConfig = {
      headers: { Authorization: await this.connectionPort.getAuthorizationHeader() },
      ...(this.insecureTlsAgent !== undefined && { httpsAgent: this.insecureTlsAgent }),
    };

    try {
      const { data } = await firstValueFrom(this.httpService.get(url, requestConfig));
      return parseCollectionResponse(data);
    } catch (error) {
      const status = (error as { response?: { status?: number } }).response?.status;

      if (status === 401 && !retried) {
        this.logger.warn('SAP OData 401 — invalidating credentials and retrying once.');
        await this.connectionPort.invalidate();
        return this.fetchCollectionWithRetry(spec, attempt, true);
      }

      if (status === 429) {
        if (attempt >= this.maxRetries) {
          throw new SapThrottleError(attempt + 1);
        }
        const backoffMs = this.exponentialBackoffMs(attempt);
        this.logger.warn(`SAP 429 on attempt ${attempt + 1}; retrying in ${backoffMs}ms.`);
        await this.sleep(backoffMs);
        return this.fetchCollectionWithRetry(spec, attempt + 1, retried);
      }

      normalizeODataError(error, status ?? 0);
    }
  }

  private exponentialBackoffMs(attempt: number): number {
    const base = this.backoffBaseMs;
    const jitter = Math.random() * base;
    return Math.floor(base * Math.pow(2, attempt) + jitter);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export function mergeSpecs(specs: SapFetchSpec[]): SapFetchSpec {
  if (specs.length === 0) {
    throw new Error('mergeSpecs: specs array must not be empty.');
  }

  const base = specs[0];

  // F10: divergent specs are a programming error — fail loud so the caller
  // can detect a misconfigured projector fan-out rather than silently fetching
  // the wrong entity set or service.
  for (let i = 1; i < specs.length; i++) {
    const s = specs[i];
    if (
      s.service !== base.service ||
      s.entitySet !== base.entitySet ||
      JSON.stringify(s.key) !== JSON.stringify(base.key) ||
      (s.odataVersion ?? 'v2') !== (base.odataVersion ?? 'v2')
    ) {
      throw new Error(
        `mergeSpecs: divergent specs at index ${i}. ` +
          `Expected service="${base.service}" entitySet="${base.entitySet}" ` +
          `key=${JSON.stringify(base.key)} odataVersion="${base.odataVersion ?? 'v2'}" ` +
          `but got service="${s.service}" entitySet="${s.entitySet}" ` +
          `key=${JSON.stringify(s.key)} odataVersion="${s.odataVersion ?? 'v2'}". ` +
          `Divergent projector fan-out specs must not be merged.`,
      );
    }
  }

  const allExpand = specs.flatMap((s) => s.expand ?? []);
  const allSelect = specs.flatMap((s) => s.select ?? []);

  const dedupedExpand = allExpand.length > 0 ? [...new Set(allExpand)] : undefined;
  const dedupedSelect = allSelect.length > 0 ? [...new Set(allSelect)] : undefined;

  return {
    service: base.service,
    entitySet: base.entitySet,
    key: base.key,
    ...(dedupedExpand !== undefined && { expand: dedupedExpand }),
    ...(dedupedSelect !== undefined && { select: dedupedSelect }),
    ...(base.odataVersion !== undefined && { odataVersion: base.odataVersion }),
  };
}
