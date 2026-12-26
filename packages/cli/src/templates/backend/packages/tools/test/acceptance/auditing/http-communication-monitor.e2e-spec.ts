/**
 * E2E — the HTTP monitor records the calls of a declared integration (change
 * `add-http-communication-monitoring`, task 4.9).
 *
 * Boots the real `AppModule`, takes the monitor bound to `AUDITING_HTTP_MONITOR` and calls a local
 * `node:http` server through a monitored `HttpService` and a monitored `fetch`, both of system
 * `fixture`, inside a business-key scope under an authenticated request context. A second app booted
 * with `AUDITING_HTTP_COMMUNICATION_ENABLED=false` makes the same calls and writes nothing.
 *
 * FIXTURE ISOLATION. Every record carries the run's correlation id and is removed in `afterAll`.
 */
import { AuditingHttpCommunicationRecorder } from '@app/auditing/http-communication/index.js';
import { AUDITING_HTTP_MONITOR, type HttpMonitor } from '@aurora/modules/index.js';
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from '@aurorajs.dev/core-back';
import { sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { firstValueFrom } from 'rxjs';
import { bootAuditingApp, type AuditingE2eApp } from './auditing-e2e.fixture.js';

const ACCOUNT_ID = randomUUID();
const TENANT_ID = randomUUID();
const BUSINESS_KEY = '2026/000123';
const DECLARATION = {
  system: 'fixture',
  level: 'PAYLOAD',
  maskedBodyFields: ['client_secret', 'access_token'],
} as const;

interface Rows {
  system: string;
  capture_level: string;
  method: string;
  url: string;
  status: number | null;
  actor_kind: string;
  actor_id: string;
  tenant_ids: string[];
  business_key: string | null;
  request_headers: Record<string, string>;
  response_headers: Record<string, string>;
  request_body: string;
  response_body: string;
  request_body_size: number;
  response_body_size: number;
  request_body_truncated: boolean;
  response_body_truncated: boolean;
  duration_ms: number;
  started_at: Date | string;
  created_at: Date | string;
}

describe('HTTP monitor (e2e)', () => {
  let server: Server;
  let baseUrl: string;

  /** Returns the wall-clock window in which the calls ran. */
  const makeCalls = async (
    monitor: HttpMonitor,
    correlationId: string,
  ): Promise<{ before: number; after: number }> => {
    const before = Date.now();
    const http = monitor.createHttpService(DECLARATION);
    const monitoredFetch = monitor.createFetch(DECLARATION);
    const body = { client_secret: 's3cr3t', visible: 'yes' };

    await RequestContext.run(
      {
        actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.ACCOUNT, id: ACCOUNT_ID },
        impersonatedBy: null,
        tenants: [TENANT_ID],
        correlationId,
      },
      () =>
        monitor.withBusinessKey(BUSINESS_KEY, async () => {
          const headers = { Authorization: 'Bearer top-secret', 'X-Request-Id': 'r1' };
          const viaAxios = await firstValueFrom(http.post(`${baseUrl}/axios`, body, { headers }));
          expect(viaAxios.data.ok).toBe(true);
          const viaFetch = await monitoredFetch(`${baseUrl}/fetch`, {
            method: 'POST',
            headers: { ...headers, 'content-type': 'application/json' },
            body: JSON.stringify(body),
          });
          expect((await viaFetch.json()).ok).toBe(true);
        }),
    );
    const after = Date.now();
    // The fetch body is read after the caller resumes: let the detached read finish.
    await new Promise((resolve) => setTimeout(resolve, 100));
    return { before, after };
  };

  const rowsOf = async (db: AuditingE2eApp['db'], correlationId: string): Promise<Rows[]> =>
    (
      await db.execute<Rows & Record<string, unknown>>(sql`
        SELECT * FROM auditing_http_communication
        WHERE correlation_id = ${correlationId} ORDER BY started_at
      `)
    ).rows;

  beforeAll(async () => {
    server = createServer((req, res) => {
      req.resume();
      req.on('end', () => {
        res.setHeader('content-type', 'application/json');
        // A visible gap between the call start and the write time of its record.
        setTimeout(
          () => res.end(JSON.stringify({ ok: true, access_token: 'server-token', path: req.url })),
          50,
        );
      });
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  describe('enabled (the default)', () => {
    let e2e: AuditingE2eApp;
    const correlationId = `e2e-http-monitor-${randomUUID()}`;
    let window: { before: number; after: number };

    beforeAll(async () => {
      e2e = await bootAuditingApp();
      window = await makeCalls(
        e2e.app.get<HttpMonitor>(AUDITING_HTTP_MONITOR, { strict: false }),
        correlationId,
      );
      await e2e.app.get(AuditingHttpCommunicationRecorder, { strict: false }).flush();
    }, 60_000);

    afterAll(async () => {
      if (!e2e) return;
      try {
        await e2e.db.execute(
          sql`DELETE FROM auditing_http_communication WHERE correlation_id = ${correlationId}`,
        );
      } finally {
        await e2e.close();
      }
    }, 30_000);

    it('writes one record per call with level, identity and business key', async () => {
      const rows = await rowsOf(e2e.db, correlationId);

      expect(rows.map((r) => r.url)).toEqual([`${baseUrl}/axios`, `${baseUrl}/fetch`]);
      for (const row of rows) {
        expect(row).toMatchObject({
          system: 'fixture',
          capture_level: 'PAYLOAD',
          method: 'POST',
          status: 200,
          actor_kind: 'ACCOUNT',
          actor_id: ACCOUNT_ID,
          tenant_ids: [TENANT_ID],
          business_key: BUSINESS_KEY,
          request_body_truncated: false,
          response_body_truncated: false,
        });
        expect(row.duration_ms).toBeGreaterThanOrEqual(0);
      }
    });

    it('stores startedAt as the call start and keeps the call order inside one flush', async () => {
      const rows = await rowsOf(e2e.db, correlationId);
      const started = rows.map((r) => new Date(r.started_at).getTime());
      const written = rows.map((r) => new Date(r.created_at).getTime());

      expect(rows.map((r) => r.url)).toEqual([`${baseUrl}/axios`, `${baseUrl}/fetch`]);
      expect(started[0]!).toBeGreaterThanOrEqual(window.before);
      expect(started[0]!).toBeLessThan(started[1]!);
      expect(started[1]!).toBeLessThanOrEqual(window.after);
      rows.forEach((row, i) => {
        // createdAt is the repository's write time: it comes after the call, never before it.
        expect(written[i]! - started[i]!).toBeGreaterThanOrEqual(row.duration_ms);
      });
    });

    it('masks the authorization header and the declared body fields, and keeps sizes', async () => {
      const rows = await rowsOf(e2e.db, correlationId);

      for (const row of rows) {
        expect(row.request_headers.authorization).toBe('[masked]');
        expect(row.request_headers['x-request-id']).toBe('r1');
        expect(JSON.parse(row.request_body)).toEqual({ client_secret: '[masked]', visible: 'yes' });
        expect(JSON.parse(row.response_body).access_token).toBe('[masked]');
        expect(row.request_body_size).toBe(
          Buffer.byteLength(JSON.stringify({ client_secret: 's3cr3t', visible: 'yes' })),
        );
        expect(row.response_body_size).toBeGreaterThan(0);
        expect(JSON.stringify(row)).not.toMatch(/top-secret|s3cr3t|server-token/);
      }
    });
  });

  describe('AUDITING_HTTP_COMMUNICATION_ENABLED=false', () => {
    let e2e: AuditingE2eApp;
    const correlationId = `e2e-http-monitor-off-${randomUUID()}`;

    beforeAll(async () => {
      e2e = await bootAuditingApp({ AUDITING_HTTP_COMMUNICATION_ENABLED: 'false' });
    }, 60_000);

    afterAll(async () => {
      await e2e?.close();
    }, 30_000);

    it('makes the real calls and writes no record', async () => {
      await makeCalls(
        e2e.app.get<HttpMonitor>(AUDITING_HTTP_MONITOR, { strict: false }),
        correlationId,
      );
      await e2e.app.get(AuditingHttpCommunicationRecorder, { strict: false }).flush();

      expect(await rowsOf(e2e.db, correlationId)).toEqual([]);
    });
  });
});
