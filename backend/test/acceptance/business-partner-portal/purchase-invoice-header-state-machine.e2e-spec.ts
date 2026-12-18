/**
 * E2E acceptance test — the purchase invoice lifecycle on the REAL state machine (T-141, PRD F9).
 *
 * Strategy: boot the full `AppModule` (real DB, real Drizzle) and drive the invoice over GraphQL
 * with `supertest`, like `fixture/state-machine-capability.e2e-spec.ts`. What it proves that the
 * unit specs cannot: the boot registration seeded the PRD machine, a transition the machine does
 * not configure is rejected and leaves the stored state alone, a configured one passes and writes
 * history, a manual edge with no roles is fail-closed, and the edition lock reads the real state
 * category through the relation.
 *
 * Automatic transitions are requested by calling the handler directly, the way a consumer job
 * would: the API input carries no `isAutomatic`. Entering `EXTENDING` or `EXTRACTED` enqueues a job
 * whose worker would act on the invoice, so this suite never enters them: the states it needs
 * beyond `RECEIVED` and `IN_REVIEW` are written straight on the row. The machine, categories and states are permanent
 * framework state written by the registration: this suite never deletes them. Everything else it
 * creates (invoices, history rows, account, role) is removed in `afterAll`, keyed to this run's own
 * ids — the dev database is shared with other worktrees.
 */
import { BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';
import { inSystemContext } from '../request-context/system-context.fixture.js';

const ENTITY_TYPE = 'BusinessPartnerPortalPurchaseInvoiceHeader';
const RUN_KEY = randomUUID().slice(0, 8);

const ROLE_ID = randomUUID();
const ACCOUNT_ID = randomUUID();
const BUSINESS_PARTNER_ID = randomUUID(); // no FK on business_partner_id: a bare id is enough
const INVOICE_IDS = {
  entry: randomUUID(),
  skipped: randomUUID(),
  pipeline: randomUUID(),
  review: randomUUID(),
  sent: randomUUID(),
};

const PERMISSIONS = [
  'businessPartnerPortal.purchaseInvoiceHeader.get',
  'businessPartnerPortal.purchaseInvoiceHeader.create',
  'businessPartnerPortal.purchaseInvoiceHeader.update',
];

type Row = Record<string, unknown>;

describe('business-partner-portal — purchase invoice state machine end to end (e2e)', () => {
  let app: INestApplication<App>;
  let moduleRef: TestingModule;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let token: string;
  let machineId: string;

  const stateIds: Record<string, string> = {};

  const rows = async (query: ReturnType<typeof sql>): Promise<Row[]> =>
    (await db.execute<Row>(query)).rows;

  function graphql(query: string, variables?: Record<string, unknown>) {
    return request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ query, variables });
  }

  const originalErrorOf = (body: {
    errors?: { extensions?: { originalError?: Record<string, unknown> } }[];
  }) => body.errors?.[0]?.extensions?.originalError;

  const createInvoice = (id: string) =>
    graphql(
      `
        mutation ($payload: BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput!) {
          businessPartnerPortalCreatePurchaseInvoiceHeader(payload: $payload) {
            id
            stateId
          }
        }
      `,
      {
        payload: {
          id,
          businessPartnerId: BUSINESS_PARTNER_ID,
          invoiceDate: '2026-09-01',
          subtotal: 100,
          taxAmount: 21,
          hasManualTaxAmounts: false,
          totalAmount: 121,
          paidAmount: 0,
          currencyCode: 'EUR',
        },
      },
    );

  const transitionInvoice = (id: string, toStateId: string) =>
    graphql(
      `
        mutation ($payload: BusinessPartnerPortalTransitionPurchaseInvoiceHeaderInput!) {
          businessPartnerPortalTransitionPurchaseInvoiceHeader(payload: $payload) {
            id
            stateId
          }
        }
      `,
      { payload: { id, toStateId } },
    );

  const updateNotes = (id: string, notes: string) =>
    graphql(
      `
        mutation ($payload: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput!) {
          businessPartnerPortalUpdatePurchaseInvoiceHeaderById(payload: $payload) {
            id
            notes
          }
        }
      `,
      { payload: { id, notes } },
    );

  /** A consumer job: an automatic transition, requested straight on the handler. */
  const automaticTransition = (id: string, toCode: string) =>
    inSystemContext(() =>
      moduleRef
        .get(BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler, { strict: false })
        .main({ id, toStateId: stateIds[toCode] }, {}, { isAutomatic: true }),
    );

  const invoiceState = async (id: string) =>
    (
      await rows(
        sql`SELECT state_id FROM business_partner_portal_purchase_invoice_header WHERE id = ${id}`,
      )
    )[0]?.state_id;

  const historyOf = (id: string) =>
    rows(
      sql`SELECT from_state_id, to_state_id, account_id, is_automatic
          FROM automation_state_machine_history WHERE item_id = ${id} ORDER BY row_id`,
    );

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-invoice-state-machine-keys-'));
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    const privateKeyPath = join(tmpKeysDir, 'oauth-private.key');
    const publicKeyPath = join(tmpKeysDir, 'oauth-public.key');
    writeFileSync(privateKeyPath, privateKey);
    writeFileSync(publicKeyPath, publicKey);
    process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;
    process.env.OAUTH_PUBLIC_KEY_PATH = publicKeyPath;

    moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    await db.execute(sql`INSERT INTO iam_role (id, name, is_master, created_at)
      VALUES (${ROLE_ID}, ${`e2e-bpp-invoice-role-${RUN_KEY}`}, false, NOW())`);
    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ACCOUNT_ID}, 'USER', ${`e2e-bpp-invoice-${ACCOUNT_ID}@test.local`}, ${`e2e-bpp-invoice-${ACCOUNT_ID}`},
        true, ${randomUUID()}, ARRAY[]::varchar[], ${JSON.stringify({ all: PERMISSIONS })}::jsonb,
        ARRAY[]::uuid[], NOW()
      )`);
    await db.execute(
      sql`INSERT INTO iam_role_account (role_id, account_id) VALUES (${ROLE_ID}, ${ACCOUNT_ID})`,
    );
    token = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_ID })).token;

    machineId = (
      await rows(
        sql`SELECT id FROM automation_state_machine_machine WHERE entity_type = ${ENTITY_TYPE} AND field = 'stateId'`,
      )
    )[0].id as string;
    for (const state of await rows(
      sql`SELECT id, code FROM automation_state_machine_state WHERE machine_id = ${machineId}`,
    )) {
      stateIds[state.code as string] = state.id as string;
    }
  }, 120_000);

  afterAll(async () => {
    const list = sql.join(
      Object.values(INVOICE_IDS).map((id) => sql`${id}`),
      sql`, `,
    );
    await db.execute(sql`DELETE FROM automation_state_machine_history WHERE item_id IN (${list})`);
    await db.execute(
      sql`DELETE FROM business_partner_portal_purchase_invoice_header WHERE id IN (${list})`,
    );
    await deleteAccessTokenFixtures(db);
    await db.execute(sql`DELETE FROM iam_role_account WHERE account_id = ${ACCOUNT_ID}`);
    await db.execute(sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`);
    await db.execute(sql`DELETE FROM iam_role WHERE id = ${ROLE_ID}`);
    await app.close();
    rmSync(tmpKeysDir, { recursive: true, force: true });
  });

  describe('registration', () => {
    it('seeds the seven categories and the ten states of the lifecycle', async () => {
      const categories = await rows(
        sql`SELECT code FROM automation_state_machine_category WHERE machine_id = ${machineId}`,
      );

      expect(categories.map((c) => c.code as string).sort((a, b) => a.localeCompare(b))).toEqual(
        ['ARCHIVED', 'ENTRY', 'ERROR', 'READY_TO_SEND', 'REVIEW', 'SENT', 'WAITING'].sort((a, b) =>
          a.localeCompare(b),
        ),
      );
      expect(Object.keys(stateIds).sort((a, b) => a.localeCompare(b))).toEqual(
        [
          'APPROVED',
          'ARCHIVED',
          'BLOCKED',
          'ERROR',
          'EXTENDING',
          'EXTRACTED',
          'IN_REVIEW',
          'PROCESSING',
          'RECEIVED',
          'SENT',
        ].sort((a, b) => a.localeCompare(b)),
      );
    });

    it('puts each state in its category', async () => {
      const states = await rows(
        sql`SELECT s.code AS code, c.code AS category
            FROM automation_state_machine_state s
            INNER JOIN automation_state_machine_category c ON c.id = s.category_id
            WHERE s.machine_id = ${machineId}`,
      );

      expect(
        Object.fromEntries(states.map((state) => [state.code as string, state.category as string])),
      ).toEqual({
        RECEIVED: 'ENTRY',
        EXTENDING: 'ENTRY',
        EXTRACTED: 'ENTRY',
        PROCESSING: 'ENTRY',
        IN_REVIEW: 'REVIEW',
        BLOCKED: 'WAITING',
        APPROVED: 'READY_TO_SEND',
        SENT: 'SENT',
        ARCHIVED: 'ARCHIVED',
        ERROR: 'ERROR',
      });
    });

    it('declares exactly the transitions of the lifecycle, each in its own mode', async () => {
      const edges = await rows(
        sql`SELECT f.code AS from_code, t.code AS to_code, tr.is_automatic AS is_automatic
            FROM automation_state_machine_transition tr
            INNER JOIN automation_state_machine_state f ON f.id = tr.from_state_id
            INNER JOIN automation_state_machine_state t ON t.id = tr.to_state_id
            WHERE tr.machine_id = ${machineId}`,
      );

      expect(
        edges
          .map(
            (edge) => `${edge.from_code}>${edge.to_code}:${edge.is_automatic ? 'auto' : 'manual'}`,
          )
          .sort((a, b) => a.localeCompare(b)),
      ).toEqual(
        [
          'RECEIVED>EXTENDING:auto',
          'RECEIVED>EXTRACTED:auto',
          'RECEIVED>IN_REVIEW:auto',
          'RECEIVED>ERROR:auto',
          'EXTENDING>EXTRACTED:auto',
          'EXTENDING>IN_REVIEW:auto',
          'EXTENDING>ERROR:auto',
          'EXTRACTED>PROCESSING:auto',
          'PROCESSING>IN_REVIEW:auto',
          'PROCESSING>BLOCKED:auto',
          'PROCESSING>APPROVED:auto',
          'PROCESSING>ERROR:auto',
          'IN_REVIEW>EXTRACTED:auto',
          'IN_REVIEW>EXTENDING:auto',
          'BLOCKED>APPROVED:auto',
          'APPROVED>SENT:auto',
          'APPROVED>ERROR:auto',
          'SENT>ARCHIVED:auto',
          'IN_REVIEW>EXTRACTED:manual',
          'IN_REVIEW>EXTENDING:manual',
          'ERROR>EXTRACTED:manual',
          'ERROR>EXTENDING:manual',
          'BLOCKED>APPROVED:manual',
        ].sort((a, b) => a.localeCompare(b)),
      );
    });

    it('gives ERROR no automatic exit, two manual exits and no edge to APPROVED', async () => {
      const edges = await rows(
        sql`SELECT tr.is_automatic AS is_automatic, t.code AS to_code
            FROM automation_state_machine_transition tr
            INNER JOIN automation_state_machine_state t ON t.id = tr.to_state_id
            WHERE tr.machine_id = ${machineId} AND tr.from_state_id = ${stateIds.ERROR}`,
      );

      expect(
        edges.map((edge) => `${edge.to_code}:${edge.is_automatic ? 'auto' : 'manual'}`).sort(),
      ).toEqual(['EXTENDING:manual', 'EXTRACTED:manual']);
    });
  });

  describe('entry', () => {
    it('creates an invoice at the initial state and records the entry in the history', async () => {
      const res = await createInvoice(INVOICE_IDS.entry);

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.businessPartnerPortalCreatePurchaseInvoiceHeader.stateId).toBe(
        stateIds.RECEIVED,
      );
      expect(await historyOf(INVOICE_IDS.entry)).toEqual([
        expect.objectContaining({
          from_state_id: null,
          to_state_id: stateIds.RECEIVED,
          account_id: ACCOUNT_ID,
        }),
      ]);
    });
  });

  describe('transitions go through the machine', () => {
    it('rejects a transition the machine does not configure and keeps the stored state', async () => {
      await createInvoice(INVOICE_IDS.skipped);

      // RECEIVED -> SENT has no edge in either mode.
      const manual = await transitionInvoice(INVOICE_IDS.skipped, stateIds.SENT);
      expect(manual.body.errors).toBeDefined();
      await expect(automaticTransition(INVOICE_IDS.skipped, 'SENT')).rejects.toThrow();

      expect(await invoiceState(INVOICE_IDS.skipped)).toBe(stateIds.RECEIVED);
      expect(await historyOf(INVOICE_IDS.skipped)).toHaveLength(1);
    });

    it('runs a configured automatic transition with no account and records it', async () => {
      await createInvoice(INVOICE_IDS.pipeline);

      await automaticTransition(INVOICE_IDS.pipeline, 'IN_REVIEW');

      expect(await invoiceState(INVOICE_IDS.pipeline)).toBe(stateIds.IN_REVIEW);
      expect((await historyOf(INVOICE_IDS.pipeline)).at(-1)).toMatchObject({
        from_state_id: stateIds.RECEIVED,
        to_state_id: stateIds.IN_REVIEW,
        account_id: null,
        is_automatic: true,
      });
    });

    it('is fail-closed on a manual edge whose roles nobody assigned', async () => {
      await createInvoice(INVOICE_IDS.review);
      await automaticTransition(INVOICE_IDS.review, 'IN_REVIEW');

      // IN_REVIEW -> EXTRACTED exists as a manual edge, shipped with no roles.
      const res = await transitionInvoice(INVOICE_IDS.review, stateIds.EXTRACTED);

      expect(res.body.errors).toBeDefined();
      expect(await invoiceState(INVOICE_IDS.review)).toBe(stateIds.IN_REVIEW);
    });
  });

  describe('edition lock by state category', () => {
    it('lets an invoice in a non-locked category be edited', async () => {
      const res = await updateNotes(INVOICE_IDS.pipeline, `edited ${RUN_KEY}`);

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.businessPartnerPortalUpdatePurchaseInvoiceHeaderById.notes).toBe(
        `edited ${RUN_KEY}`,
      );
    });

    it('rejects the edition of an invoice whose state is in the SENT category', async () => {
      await createInvoice(INVOICE_IDS.sent);
      // Written on the row: the way there goes through EXTRACTED, whose entry enqueues a job.
      await db.execute(
        sql`UPDATE business_partner_portal_purchase_invoice_header
            SET state_id = ${stateIds.SENT} WHERE id = ${INVOICE_IDS.sent}`,
      );

      const res = await updateNotes(INVOICE_IDS.sent, `late edit ${RUN_KEY}`);

      expect(originalErrorOf(res.body)).toMatchObject({
        translation: 'business-partner-portal.error.purchaseInvoiceNotEditable',
      });
      expect(
        (
          await rows(
            sql`SELECT notes FROM business_partner_portal_purchase_invoice_header WHERE id = ${INVOICE_IDS.sent}`,
          )
        )[0].notes,
      ).toBeNull();
    });
  });
});
