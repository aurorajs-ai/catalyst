/**
 * E2E acceptance test — what happened to an invoice (T-144, PRD F14).
 *
 * Boots the full `AppModule` (real DB, real Drizzle) and reads one invoice over GraphQL with
 * `supertest`, like `purchase-invoice-header-state-machine.e2e-spec.ts`. It proves the two
 * navigations the invoice detail depends on:
 * - `stateHistories`: declared in the header YAML as a cross-BC one-to-many onto the automation
 *   state history (soft reference `itemId`), loaded through `constraint.relations`.
 * - `decisions`: declared in the header YAML as a cross-BC one-to-many onto the rules engine
 *   decisions (soft reference `itemId`): what the rules did and why, written by the engine.
 * - `traces`: the trace rows the module owns. The rules engine leaves none of them.
 *
 * Everything it creates (invoice, history rows, account, role) is removed in `afterAll`, keyed to
 * this run's own ids — the dev database is shared with other worktrees.
 */
import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { AutomationCreateRulesEngineDecisionService } from '@app/automation/rules-engine-decision/application/create/automation-create-rules-engine-decision.service.js';
import { AutomationGetRulesEngineDecisionsService } from '@app/automation/rules-engine-decision/application/get/automation-get-rules-engine-decisions.service.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION, type HandlerMeta } from '@aurorajs.dev/core-back';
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

const RUN_KEY = randomUUID().slice(0, 8);
const ROLE_ID = randomUUID();
const ACCOUNT_ID = randomUUID();
const BUSINESS_PARTNER_ID = randomUUID(); // no FK on business_partner_id: a bare id is enough
const INVOICE_ID = randomUUID();
const DELETED_INVOICE_ID = randomUUID(); // deleted by a test: only its decision row must outlive it

const PERMISSIONS = [
  'businessPartnerPortal.purchaseInvoiceHeader.get',
  'businessPartnerPortal.purchaseInvoiceHeader.create',
  'businessPartnerPortal.purchaseInvoiceTrace.get',
];

type Row = Record<string, unknown>;

describe('business-partner-portal — invoice state history and trace (e2e)', () => {
  let app: INestApplication<App>;
  let moduleRef: TestingModule;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let token: string;

  const rows = async (query: ReturnType<typeof sql>): Promise<Row[]> =>
    (await db.execute<Row>(query)).rows;

  const graphql = (query: string, variables?: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ query, variables });

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-invoice-trace-keys-'));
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
      VALUES (${ROLE_ID}, ${`e2e-bpp-trace-role-${RUN_KEY}`}, false, NOW())`);
    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ACCOUNT_ID}, 'USER', ${`e2e-bpp-trace-${ACCOUNT_ID}@test.local`}, ${`e2e-bpp-trace-${ACCOUNT_ID}`},
        true, ${randomUUID()}, ARRAY[]::varchar[], ${JSON.stringify({ all: PERMISSIONS })}::jsonb,
        ARRAY[]::uuid[], NOW()
      )`);
    await db.execute(
      sql`INSERT INTO iam_role_account (role_id, account_id) VALUES (${ROLE_ID}, ${ACCOUNT_ID})`,
    );
    token = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_ID })).token;
  }, 120_000);

  afterAll(async () => {
    await db.execute(
      sql`DELETE FROM business_partner_portal_purchase_invoice_trace WHERE purchase_invoice_header_id = ${INVOICE_ID}`,
    );
    await db.execute(
      sql`DELETE FROM automation_state_machine_history WHERE item_id IN (${INVOICE_ID}, ${DELETED_INVOICE_ID})`,
    );
    await db.execute(
      sql`DELETE FROM automation_rules_engine_decision WHERE item_id IN (${INVOICE_ID}, ${DELETED_INVOICE_ID})`,
    );
    await db.execute(
      sql`DELETE FROM business_partner_portal_purchase_invoice_header WHERE id = ${INVOICE_ID}`,
    );
    await deleteAccessTokenFixtures(db);
    await db.execute(sql`DELETE FROM iam_role_account WHERE account_id = ${ACCOUNT_ID}`);
    await db.execute(sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`);
    await db.execute(sql`DELETE FROM iam_role WHERE id = ${ROLE_ID}`);
    await app.close();
    rmSync(tmpKeysDir, { recursive: true, force: true });
  });

  it('creates an invoice so that its entry is in the history', async () => {
    const res = await graphql(
      `
        mutation ($payload: BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput!) {
          businessPartnerPortalCreatePurchaseInvoiceHeader(payload: $payload) {
            id
          }
        }
      `,
      {
        payload: {
          id: INVOICE_ID,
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

    expect(res.body.errors).toBeUndefined();
  });

  it('loads the state history of the invoice through the stateHistories navigation', async () => {
    const res = await graphql(
      `
        query ($id: ID, $constraint: QueryStatementInput) {
          businessPartnerPortalFindPurchaseInvoiceHeaderById(id: $id, constraint: $constraint) {
            id
            stateHistories {
              id
              isAutomatic
              accountId
              createdAt
              fromState {
                nameI18n
              }
              toState {
                nameI18n
              }
            }
          }
        }
      `,
      {
        id: INVOICE_ID,
        constraint: {
          relations: { stateHistories: { relations: { fromState: true, toState: true } } },
        },
      },
    );

    expect(res.body.errors).toBeUndefined();
    const invoice = res.body.data.businessPartnerPortalFindPurchaseInvoiceHeaderById;
    expect(invoice.stateHistories).toHaveLength(1);
    expect(invoice.stateHistories[0]).toMatchObject({
      isAutomatic: false,
      accountId: ACCOUNT_ID,
      fromState: null,
      toState: { nameI18n: expect.any(Object) },
    });
  });

  const FIND_WITH_TRACES = `
    query ($id: ID, $constraint: QueryStatementInput) {
      businessPartnerPortalFindPurchaseInvoiceHeaderById(id: $id, constraint: $constraint) {
        id
        traces {
          id
          eventType
          accountId
          detail
          createdAt
        }
      }
    }
  `;

  describe('decisions', () => {
    const FIND_WITH_DECISIONS = `
      query ($id: ID, $constraint: QueryStatementInput) {
        businessPartnerPortalFindPurchaseInvoiceHeaderById(id: $id, constraint: $constraint) {
          id
          decisions {
            id
            accountId
            contentHash
            stoppedAtRuleId
            facts
            rules
            entity {
              entityType
            }
          }
        }
      }
    `;
    const DECISIONS_CONSTRAINT = {
      relations: {
        decisions: { order: [{ field: 'rowId', dir: 'asc' }], relations: { entity: true } },
      },
    };

    const decisionsOfInvoice = async () => {
      const res = await graphql(FIND_WITH_DECISIONS, {
        id: INVOICE_ID,
        constraint: DECISIONS_CONSTRAINT,
      });

      expect(res.body.errors).toBeUndefined();

      return res.body.data.businessPartnerPortalFindPurchaseInvoiceHeaderById.decisions as Row[];
    };

    /** The engine writes this row on every `evaluate`; the test writes it through the same service. */
    const recordDecision = async (
      accountId: string | null,
      ruleName: string,
      itemId: string = INVOICE_ID,
    ) => {
      const entityId = (
        await rows(
          sql`SELECT id FROM automation_rules_engine_entity WHERE entity_type = 'BusinessPartnerPortalPurchaseInvoiceHeader'`,
        )
      )[0].id as string;

      await moduleRef.get(AutomationCreateRulesEngineDecisionService, { strict: false }).main(
        {
          id: randomUUID(),
          entityId,
          itemId,
          accountId,
          contentHash: 'a'.repeat(64),
          stoppedAtRuleId: null,
          facts: { DISCREPANCY_SUPPLIER_INVOICE_NUMBER: false },
          rules: [
            {
              ruleId: randomUUID(),
              definitionId: randomUUID(),
              definitionRowId: randomUUID(),
              ruleName,
              priority: 10,
              isMatched: true,
              conditions: [
                {
                  fieldCode: 'DISCREPANCY_SUPPLIER_INVOICE_NUMBER',
                  operatorCode: 'EQUALS',
                  value: 'false',
                  values: null,
                  outcome: 'held',
                },
              ],
              actions: [
                {
                  actionTypeCode: 'REVIEW',
                  sort: 1,
                  parameters: {},
                  status: 'succeeded',
                  output: { toStateCode: 'IN_REVIEW' },
                },
                {
                  actionTypeCode: 'SEND_NOTICE',
                  sort: 2,
                  parameters: {},
                  status: 'failed',
                  error: { code: 'ACTION_FAILED', message: 'mailbox not found' },
                },
              ],
            },
          ],
        },
        {} as HandlerMeta,
      );
    };

    it('resolves an empty decisions list for an invoice nobody evaluated yet', async () => {
      expect(await decisionsOfInvoice()).toEqual([]);
    });

    it('loads the decisions of the invoice, in insertion order, through the decisions navigation', async () => {
      await recordDecision(ACCOUNT_ID, 'E2E rule');
      await recordDecision(null, 'E2E rule again');

      const decisions = await decisionsOfInvoice();

      expect(decisions).toHaveLength(2);
      expect(decisions[0]).toMatchObject({
        accountId: ACCOUNT_ID,
        contentHash: 'a'.repeat(64),
        stoppedAtRuleId: null,
        facts: { DISCREPANCY_SUPPLIER_INVOICE_NUMBER: false },
        entity: { entityType: 'BusinessPartnerPortalPurchaseInvoiceHeader' },
        rules: [
          {
            ruleName: 'E2E rule',
            isMatched: true,
            actions: [
              { actionTypeCode: 'REVIEW', status: 'succeeded' },
              { actionTypeCode: 'SEND_NOTICE', status: 'failed', error: { code: 'ACTION_FAILED' } },
            ],
          },
        ],
      });
      expect(decisions[1]).toMatchObject({ accountId: null });
    });

    it('keeps the decisions of an invoice that was deleted through the delete service', async () => {
      const deletedInvoiceId = DELETED_INVOICE_ID;
      const created = await graphql(
        `
          mutation ($payload: BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput!) {
            businessPartnerPortalCreatePurchaseInvoiceHeader(payload: $payload) {
              id
            }
          }
        `,
        {
          payload: {
            id: deletedInvoiceId,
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
      expect(created.body.errors).toBeUndefined();
      await recordDecision(ACCOUNT_ID, 'Survives the invoice', deletedInvoiceId);
      const decisionsOf = () =>
        moduleRef
          .get(AutomationGetRulesEngineDecisionsService, { strict: false })
          .main({ where: { itemId: { eq: deletedInvoiceId } } });
      expect(await decisionsOf()).toHaveLength(1);

      await inSystemContext(() =>
        moduleRef
          .get(BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService, { strict: false })
          .main(deletedInvoiceId),
      );

      expect(
        await rows(
          sql`SELECT id FROM business_partner_portal_purchase_invoice_header WHERE id = ${deletedInvoiceId}`,
        ),
      ).toEqual([]);
      expect(await decisionsOf()).toHaveLength(1);
    });
  });

  describe('traces', () => {
    const writeTrace = (accountId: string | null) =>
      moduleRef.get(BusinessPartnerPortalCreatePurchaseInvoiceTraceService, { strict: false }).main(
        {
          id: randomUUID(),
          purchaseInvoiceHeaderId: INVOICE_ID,
          eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.SUPPLIER_TIN_MISMATCH,
          accountId,
          detail: { readTin: 'B123', supplierTin: 'B456' },
        },
        {} as HandlerMeta,
      );

    it('loads the rows other flows wrote through the traces navigation', async () => {
      await writeTrace(ACCOUNT_ID);
      await writeTrace(null);

      const res = await graphql(FIND_WITH_TRACES, {
        id: INVOICE_ID,
        constraint: { relations: { traces: { order: [{ field: 'rowId', dir: 'asc' }] } } },
      });

      expect(res.body.errors).toBeUndefined();
      const traces = res.body.data.businessPartnerPortalFindPurchaseInvoiceHeaderById.traces;
      expect(traces).toHaveLength(2);
      expect(traces[0]).toMatchObject({
        eventType: 'SUPPLIER_TIN_MISMATCH',
        accountId: ACCOUNT_ID,
        detail: { readTin: 'B123', supplierTin: 'B456' },
      });
      expect(traces[0].createdAt).toEqual(expect.any(String));
      expect(traces[1].accountId).toBeNull();
    });
  });

  describe('append-only API', () => {
    it('reads the trace over REST', async () => {
      const res = await request(app.getHttpServer())
        .post('/business-partner-portal/purchase-invoice-traces/get')
        .set('Authorization', `Bearer ${token}`)
        .send({ query: { where: { purchaseInvoiceHeaderId: { eq: INVOICE_ID } } } });

      expect(res.status).toBeLessThan(300);
      expect(res.body.length).toBeGreaterThan(0);
    });

    it('exposes no GraphQL mutation over the trace', async () => {
      const res = await graphql(`
        {
          __type(name: "Mutation") {
            fields {
              name
            }
          }
        }
      `);

      const names = (res.body.data.__type.fields as { name: string }[]).map((field) => field.name);
      expect(names.filter((name) => name.includes('PurchaseInvoiceTrace'))).toEqual([]);
    });

    it.each([
      ['post', '/business-partner-portal/purchase-invoice-trace/create'],
      ['put', '/business-partner-portal/purchase-invoice-trace/update'],
      ['delete', `/business-partner-portal/purchase-invoice-trace/delete/${randomUUID()}`],
    ] as const)('has no REST route to write: %s %s', async (method, url) => {
      const res = await request(app.getHttpServer())
        [method](url)
        .set('Authorization', `Bearer ${token}`)
        .send({});

      expect(res.status).toBe(404);
    });
  });
});
