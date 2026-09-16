/**
 * E2E acceptance test — `GET /biller/invoice-document/:id` (design D3/D4, `biller-invoice-document`
 * spec). This is the ONLY test in this change that exercises the endpoint end to end: every other
 * spec in `@app/biller/flows/application/render-invoice-document/` mocks the reader and hand-writes
 * ISO fixtures for stored dates/times, which cannot reproduce the DB's actual timestamp shape:
 * `toPeriodWindow` needs a Postgres-acceptable literal built from `periodStart`/`periodEnd`, and
 * `billerFormatTime` needs to parse the value the database actually returns (a space, not a `T`).
 * Both columns this suite writes (`period_start`, `period_end`, `occurred_at`) are
 * `timestamp(mode:'string', withTimezone:true)`: Postgres round-trips them as
 * `YYYY-MM-DD HH:mm:ss+00`, never as the hand-written ISO literal every other spec in this change
 * uses — only a REAL read through a REAL database reproduces that shape.
 *
 * Fixture rows are raw SQL inserts, not the generated handlers: `biller_customer.billing_cycle_id`,
 * `biller_device.tariff_id` and `biller_invoice.billing_run_id` carry no FK constraint in this BC
 * (`avoidConstraint: true` — verified via `pg_constraint`, same property
 * `biller-billing-run-reservation-index.e2e-spec.ts` in this directory relies on), so an arbitrary
 * UUID is valid for this test's purposes and raw SQL is the simplest way to control every column's
 * exact value.
 *
 * Auth bootstrap recipe (`local-provider` strategy + `ACCOUNT_LOADER` override + a throwaway RSA
 * key) is taken verbatim from `test/acceptance/iam/user-sensitive-fields-masking.e2e-spec.ts`;
 * binary-buffering the streamed PDF response is taken verbatim from
 * `test/acceptance/storage-account/storage-account-private-file-signature.e2e-spec.ts`.
 *
 * Jest + @Auth ESM limitation: `AuroraHubConsumerAdapter` is mocked BEFORE any import — same mock
 * every full-AppModule e2e in this repo carries.
 */

// Mock ESM-importing module BEFORE imports (jwks-rsa ESM blocker — project memory).
jest.mock(
  '@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter',
  () => ({
    AuroraHubConsumerAdapter: class AuroraHubConsumerAdapterMock {
      getPassportOptions() {
        return { jwtFromRequest: () => null, secretOrKey: 'mock' };
      }
      validate(): Promise<Record<string, never>> {
        return Promise.resolve({});
      }
    },
  }),
);

import { billerMaskIban } from '@app/biller/flows/application/render-invoice-document/biller-mask-iban.function';
import { ACCOUNT_LOADER } from '@aurora/modules/authentication/domain/ports';
import { LocalProviderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { ExtractJwt } from 'passport-jwt';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../../../src/app.module';

const TEST_JWT_SECRET = 'biller-render-invoice-document-e2e-secret';

/**
 * Reconstructs the printed text of a pdfmake/PDFKit buffer well enough to assert substring
 * presence/absence, with no PDF-parsing dependency. PDFKit's standard (unembedded) fonts draw each
 * glyph as its own character code, so a `<hexbytes>` operand inside a `TJ`/`Tj` array is plain
 * latin1 text, not a font-specific glyph id — decoding every hex string in document order
 * reconstructs each drawn run contiguously (kerning adjustments between them are plain numbers,
 * skipped by the hex-only regex). Verified against a probe render: `<446f6d69...>` decodes to
 * `"Domiciliacion "`; the digits/asterisks/letters this test searches for are unaffected by any
 * encoding subtlety accented characters elsewhere in the document might hit.
 */
function extractPdfText(buffer: Buffer): string {
  const raw = buffer.toString('latin1');
  const streamRe = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let text = '';
  let streamMatch: RegExpExecArray | null;
  while ((streamMatch = streamRe.exec(raw))) {
    let content: string;
    try {
      content = inflateSync(Buffer.from(streamMatch[1], 'latin1')).toString('latin1');
    } catch {
      continue; // not a FlateDecode content stream (e.g. an embedded image XObject) — nothing to read
    }
    const hexRe = /<([0-9a-fA-F]+)>/g;
    let hexMatch: RegExpExecArray | null;
    while ((hexMatch = hexRe.exec(content))) {
      text += Buffer.from(hexMatch[1], 'hex').toString('latin1');
    }
  }
  return text;
}

const accountWithGet = { id: 'e2e-invoice-doc-with-get', dPermissions: { all: ['biller.invoice.get'] } };
const accountNoPerms = { id: 'e2e-invoice-doc-no-perms', dPermissions: { all: [] as string[] } };

describe('GET /biller/invoice-document/:id (e2e)', () => {
  let app: INestApplication<App>;
  let moduleRef: TestingModule;
  let db: NodePgDatabase;
  let tmpKeysDir: string;
  let tokenWithGet: string;
  let tokenNoPerms: string;

  const customerId = randomUUID();
  const deviceId = randomUUID();
  const transitId = randomUUID();
  const invoiceId = randomUUID();
  const lineId = randomUUID();
  // Fits varchar(64), unique per run.
  const invoiceNumber = `E2E-${randomUUID().slice(0, 8).toUpperCase()}-0626`;
  const idempotencyKey = `e2e:${randomUUID()}`;
  const customerCode = `E2E-CUST-${randomUUID().slice(0, 8)}`;
  const deviceCode = `E2E-DEV-${randomUUID().slice(0, 8)}`;
  const customerIban = 'ES1234567890123456007491';

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // JwtSignerAdapter reads a real RSA key from disk at DI-container compile time regardless of
    // the overridden LocalProviderAdapter below (same constraint as the iam precedent).
    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-keys-'));
    const { privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    const privateKeyPath = join(tmpKeysDir, 'oauth-private.key');
    writeFileSync(privateKeyPath, privateKey);
    process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;

    const accountsBySub: Record<string, unknown> = {
      [accountWithGet.id]: accountWithGet,
      [accountNoPerms.id]: accountNoPerms,
    };

    moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ACCOUNT_LOADER)
      .useValue({ loadById: jest.fn() })
      .overrideProvider(LocalProviderAdapter)
      .useValue({
        getPassportOptions: () => ({
          jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
          passReqToCallback: true,
          secretOrKey: TEST_JWT_SECRET,
        }),
        validate: (_req: unknown, payload: { sub: string }) =>
          Promise.resolve(accountsBySub[payload.sub]),
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });

    // Every timestamp column below is `timestamp(mode:'string', withTimezone:true)`. Writing an
    // ISO literal here is fine — Postgres accepts ISO on INSERT — but SELECTing it back returns
    // `YYYY-MM-DD HH:mm:ss+00` (drizzle installs a noop parser for this mode), which is exactly the
    // shape the render path must survive.
    await db.execute(sql`
      INSERT INTO biller_customer
        (id, code, name, surname, tax_id, address, postal_code, city, iban, billing_cycle_id)
      VALUES
        (${customerId}, ${customerCode}, 'E2E', 'Tester', '00000000T', 'Calle Falsa 123', '28080',
         'Madrid', ${customerIban}, ${randomUUID()})
    `);

    await db.execute(sql`
      INSERT INTO biller_device (id, customer_id, code, tariff_id, serial_number, delivered_at)
      VALUES (${deviceId}, ${customerId}, ${deviceCode}, ${randomUUID()}, ${deviceCode}, '2025-01-01T00:00:00.000Z')
    `);

    // Inside the '202606' window — exercises `billerFormatDate`/`billerFormatTime` against a REAL
    // DB-shaped `occurred_at`, which is exactly what the mocked unit specs in this change cannot do.
    await db.execute(sql`
      INSERT INTO biller_transit
        (id, external_id, device_id, customer_id, event_type, occurred_at, description,
         base_amount, discount_amount, tax_rate, net_amount, gross_amount)
      VALUES
        (${transitId}, ${`ext-${transitId}`}, ${deviceId}, ${customerId}, 'CHARGE',
         '2026-06-15T10:30:00.000Z', 'AP-6 E2E', '0.70', '0.00', '0.21', '0.70', '0.85')
    `);

    await db.execute(sql`
      INSERT INTO biller_invoice
        (id, billing_run_id, customer_id, period, period_start, period_end, issued_at, due_date,
         number, idempotency_key, net_total, tax_total, gross_total)
      VALUES
        (${invoiceId}, ${randomUUID()}, ${customerId}, '202606',
         '2026-06-01T00:00:00.000Z', '2026-06-30T23:59:59.999Z', '2026-06-30T00:00:00.000Z',
         '2026-07-07T00:00:00.000Z', ${invoiceNumber}, ${idempotencyKey}, '0.70', '0.15', '0.85')
    `);

    await db.execute(sql`
      INSERT INTO biller_invoice_line (id, invoice_id, concept, device_id, device_count, net_amount, tax_rate, gross_amount, sort)
      VALUES (${lineId}, ${invoiceId}, 'Peajes Autopistas', ${deviceId}, 1, '0.70', '0.21', '0.85', 1)
    `);

    const jwt = new JwtService({ secret: TEST_JWT_SECRET });
    tokenWithGet = jwt.sign({ sub: accountWithGet.id });
    tokenNoPerms = jwt.sign({ sub: accountNoPerms.id });
  }, 60_000);

  afterAll(async () => {
    await db?.execute(sql`DELETE FROM biller_invoice_line WHERE id = ${lineId}`);
    await db?.execute(sql`DELETE FROM biller_invoice WHERE id = ${invoiceId}`);
    await db?.execute(sql`DELETE FROM biller_transit WHERE id = ${transitId}`);
    await db?.execute(sql`DELETE FROM biller_device WHERE id = ${deviceId}`);
    await db?.execute(sql`DELETE FROM biller_customer WHERE id = ${customerId}`);

    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  const getBuffered = (id: string, token: string) =>
    request(app.getHttpServer())
      .get(`/biller/invoice-document/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .buffer(true)
      .parse((response, callback) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => callback(null, Buffer.concat(chunks)));
      });

  it('renders a real PDF from a real read through a real database', async () => {
    const res = await getBuffered(invoiceId, tokenWithGet).expect(200);

    expect(res.headers['content-type']).toContain('application/pdf');
    expect(res.headers['content-disposition']).toContain(invoiceNumber);
    expect((res.body as Buffer).subarray(0, 4).toString()).toBe('%PDF');
  });

  it('prints the masked account in the "Domiciliación bancaria" row and never the raw IBAN', async () => {
    const res = await getBuffered(invoiceId, tokenWithGet).expect(200);

    const text = extractPdfText(res.body as Buffer);

    expect(text).toContain(billerMaskIban(customerIban));
    expect(text).not.toContain(customerIban);
  });

  it('refuses an unauthenticated request with 401 and streams nothing', async () => {
    await request(app.getHttpServer()).get(`/biller/invoice-document/${invoiceId}`).expect(401);
  });

  it('refuses a caller without biller.invoice.get (401 at the transport, 403 in body — same shape as every other @Auth guard in this repo) and streams no document', async () => {
    const res = await getBuffered(invoiceId, tokenNoPerms).expect(401);

    const body = JSON.parse((res.body as Buffer).toString('utf-8'));
    expect(body.statusCode).toBe(403);
    expect((res.body as Buffer).subarray(0, 4).toString()).not.toBe('%PDF');
  });

  it('answers an unknown invoice id with 404', async () => {
    await getBuffered(randomUUID(), tokenWithGet).expect(404);
  });
});
