/**
 * E2E acceptance test — the purchase invoice review screen's backend (T-154): the `preview` and
 * `save` operations of the header and the retirement of the nine child create/update/delete
 * operations.
 *
 * Strategy: boot the full `AppModule` (real DB, real Drizzle) and drive both transports with
 * `supertest`, like `purchase-invoice-header-state-machine.e2e-spec.ts`. What it proves that the
 * unit specs cannot: the preview reads and writes nothing; the save stores header, lines, line
 * taxes, breakdown and header + line custom-field values in ONE transaction (a failing line
 * custom-field value rolls the header delta back too) and sends the invoice to the rules engine
 * afterwards; the edition lock (409) and the OUTGOING payment-method check (400) reject before any
 * write; the save never touches `extractedData`; a supplier selection repeats the master-data copy
 * even for the same supplier; the removed child operations are gone from both transports.
 *
 * Fixtures: the invoice is created through the real create mutation, the lines through the save
 * itself. Master data (legal entity, tenant, supplier, purchase taxes, payment methods) and the
 * custom-field catalog are seeded here; nothing relies on existing rows. The rules engine of a
 * shared dev database may hold rules of other work, so "the invoice went to the engine" is proven
 * by spying on the evaluation service (calls through), not by the traces a rule would leave.
 *
 * Cleanup: everything this suite creates is removed in `afterAll`, keyed to this run's own ids —
 * the dev database is shared with other worktrees. Invoices in the SENT category stay valid rows
 * to delete: the state machine, categories and states are permanent framework state it never
 * touches.
 */
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql, type SQL } from 'drizzle-orm';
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

const RUN_KEY = randomUUID().slice(0, 8);

const ACCOUNT_ID = randomUUID();
const TENANT_ID = randomUUID();
const SUPPLIER_ID = randomUUID();
const SUPPLIER_TIN = `ES-E2E-${RUN_KEY}`;
const SUPPLIER_NAME = `E2E Supplier ${RUN_KEY}`;
const SUPPLIER_WITHOUT_ADDRESS_ID = randomUUID(); // only an inactive BILLING address
const ADDRESS_COUNTRY_ID = randomUUID(); // a real row: the copy reads its ISO alpha-2 code
const ADDRESS_AREA_1_ID = randomUUID();
const ADDRESS_AREA_2_ID = randomUUID();
const PRIMARY_ADDRESS_ID = randomUUID();
const OTHER_ADDRESS_IDS = [randomUUID(), randomUUID(), randomUUID()]; // non-primary, inactive, SHIPPING
const COUNTRY_ID = randomUUID(); // no FK on country_id: a bare id is enough
const TAX_GROUP_ID = randomUUID(); // no FK on tax_group_id
const LEGAL_ENTITY_ID = randomUUID();
const VAT21_ID = randomUUID();
const VAT10_ID = randomUUID();
const OUTGOING_METHOD_ID = randomUUID();
const INCOMING_METHOD_ID = randomUUID();
const GROUP_ID = randomUUID();
const HEADER_DEF_ID = randomUUID();
const LINE_DEF_ID = randomUUID();

const HEADER_ENTITY_TYPE = 'BusinessPartnerPortalPurchaseInvoiceHeader';
const POSITION_ENTITY_TYPE = 'BusinessPartnerPortalPurchaseInvoicePosition';

const PERMISSIONS = [
  'businessPartnerPortal.purchaseInvoiceHeader.get',
  'businessPartnerPortal.purchaseInvoiceHeader.create',
  'businessPartnerPortal.purchaseInvoiceHeader.update',
  'tools.customFieldGroup.create',
  'tools.customFieldDefinition.create',
];

type Row = Record<string, unknown>;

const HEADER_TABLE = 'business_partner_portal_purchase_invoice_header';
const POSITION_TABLE = 'business_partner_portal_purchase_invoice_position';
const POSITION_TAX_TABLE = 'business_partner_portal_purchase_invoice_position_tax';
const BREAKDOWN_TABLE = 'business_partner_portal_purchase_invoice_tax_breakdown';
const TRACE_TABLE = 'business_partner_portal_purchase_invoice_trace';
const HEADER_CFV_TABLE = 'business_partner_portal_purchase_invoice__e204e4eb16';
const POSITION_CFV_TABLE = 'business_partner_portal_purchase_invoice__0a13dcbcf2';

const PREVIEW = `
  query ($payload: BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput!) {
    businessPartnerPortalPreviewPurchaseInvoiceHeader(payload: $payload) {
      subtotal
      taxAmount
      totalAmount
      positions { id taxes { id taxId percentage amount } }
      taxBreakdowns { key taxId percentage base amount }
      warnings { code rowKind rowId detail }
      supplierTin { verdict readTin masterTin }
      legalEntityTin { verdict readTin masterTin }
    }
  }
`;

const SAVE = `
  mutation ($payload: BusinessPartnerPortalSavePurchaseInvoiceHeaderInput!) {
    businessPartnerPortalSavePurchaseInvoiceHeader(payload: $payload) {
      id
      supplierInvoiceNumber
      notes
      paymentMethodId
      subtotal
      taxAmount
      totalAmount
      hasManualTaxAmounts
      supplierLegalName
      supplierTin
    }
  }
`;

const CREATE = `
  mutation ($payload: BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput!) {
    businessPartnerPortalCreatePurchaseInvoiceHeader(payload: $payload) { id stateId }
  }
`;

describe('business-partner-portal — purchase invoice review: preview and save (e2e)', () => {
  let app: INestApplication<App>;
  let moduleRef: TestingModule;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;
  let token: string;
  let machineId: string;

  const stateIds: Record<string, string> = {};
  const invoiceIds: string[] = [];

  const rows = async (query: SQL): Promise<Row[]> => (await db.execute<Row>(query)).rows;

  const graphql = (query: string, variables?: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ query, variables });

  const rest = (method: 'post' | 'put' | 'delete', path: string, body?: Record<string, unknown>) =>
    request(app.getHttpServer())
      [method](`/${path}`)
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send(body);

  const originalErrorOf = (body: {
    errors?: { extensions?: { originalError?: Record<string, unknown> } }[];
  }) => body.errors?.[0]?.extensions?.originalError;

  /**
   * Creates an invoice through the real create mutation; optionally assigns the legal entity and
   * the supplier. Without a supplier the tax catalog is empty and every picked tax derives 0.
   */
  const createInvoice = async ({
    withLegalEntity = true,
    withSupplier = false,
  } = {}): Promise<string> => {
    const id = randomUUID();
    invoiceIds.push(id);

    const res = await graphql(CREATE, {
      payload: {
        id,
        invoiceDate: '2026-09-01',
        subtotal: 100,
        taxAmount: 21,
        hasManualTaxAmounts: false,
        totalAmount: 121,
        paidAmount: 0,
        currencyCode: 'EUR',
      },
    });
    expect(res.body.errors).toBeUndefined();

    // Direct writes: the create input would run the master-data copy this fixture must not have, and
    // the way to IN_REVIEW, the editable state a review starts in, goes through the flow.
    await db.execute(
      sql.raw(
        `UPDATE ${HEADER_TABLE} SET state_id = '${stateIds.IN_REVIEW}'${
          withLegalEntity ? `, legal_entity_id = '${LEGAL_ENTITY_ID}'` : ''
        }${withSupplier ? `, business_partner_id = '${SUPPLIER_ID}'` : ''} WHERE id = '${id}'`,
      ),
    );

    return id;
  };

  const savePayload = (id: string, overrides: Record<string, unknown> = {}) => ({
    id,
    hasManualTaxAmounts: false,
    isSupplierSelected: false,
    isLegalEntitySelected: false,
    positions: [],
    taxBreakdownAmounts: [],
    ...overrides,
  });

  const line = (
    overrides: Partial<{
      id: string;
      description: string;
      quantity: number;
      unitPrice: number;
      discountPercent: number | null;
      discountAmount: number | null;
      taxes: { id: string; taxId: string }[];
      customFieldValues: { definitionId: string; value: unknown }[];
    }> = {},
  ) => ({
    id: randomUUID(),
    description: 'E2E line',
    quantity: 1,
    unitPrice: 100,
    discountPercent: 0,
    taxes: [{ id: randomUUID(), taxId: VAT21_ID }],
    ...overrides,
  });

  const positionsOf = (invoiceId: string) =>
    rows(
      sql.raw(
        `SELECT id, row_id, position_number, description, position_total FROM ${POSITION_TABLE}
         WHERE purchase_invoice_header_id = '${invoiceId}' ORDER BY position_number`,
      ),
    );

  const positionTaxesOf = (invoiceId: string) =>
    rows(
      sql.raw(
        `SELECT t.id, t.purchase_invoice_position_id, t.tax_id, t.percentage, t.amount
         FROM ${POSITION_TAX_TABLE} t
         JOIN ${POSITION_TABLE} p ON p.id = t.purchase_invoice_position_id
         WHERE p.purchase_invoice_header_id = '${invoiceId}'`,
      ),
    );

  const breakdownsOf = (invoiceId: string) =>
    rows(
      sql.raw(
        `SELECT id, tax_id, percentage, base, amount FROM ${BREAKDOWN_TABLE}
         WHERE purchase_invoice_header_id = '${invoiceId}' ORDER BY percentage DESC`,
      ),
    );

  const headerOf = async (invoiceId: string) =>
    (
      await rows(
        sql.raw(
          `SELECT subtotal, tax_amount, total_amount, notes, supplier_invoice_number,
                  has_manual_tax_amounts, extracted_data, supplier_tin, supplier_legal_name,
                  business_partner_id, supplier_address_line_1, supplier_address_line_2, supplier_city,
                  supplier_postal_code, supplier_province, supplier_country_code
           FROM ${HEADER_TABLE} WHERE id = '${invoiceId}'`,
        ),
      )
    )[0];

  const tracesOf = (invoiceId: string, eventType: string) =>
    rows(
      sql.raw(
        `SELECT detail, account_id FROM ${TRACE_TABLE}
         WHERE purchase_invoice_header_id = '${invoiceId}' AND event_type = '${eventType}'
         ORDER BY row_id`,
      ),
    );

  const evaluationSpy = () =>
    vi.spyOn(
      moduleRef.get(BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService, {
        strict: false,
      }),
      'main',
    );

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-invoice-review-keys-'));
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

    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ACCOUNT_ID}, 'USER', ${`e2e-bpp-review-${ACCOUNT_ID}@test.local`}, ${`e2e-bpp-review-${ACCOUNT_ID}`},
        true, ${randomUUID()}, ARRAY[]::varchar[], ${JSON.stringify({ all: PERMISSIONS })}::jsonb,
        ARRAY[]::uuid[], NOW()
      )`);
    token = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_ID })).token;

    // Master data. None of these tables has a foreign key towards the others.
    await db.execute(sql`INSERT INTO iam_tenant (id, name, is_active)
      VALUES (${TENANT_ID}, ${SUPPLIER_NAME}, true)`);
    await db.execute(sql`INSERT INTO business_partner_portal_business_partner (id, tenant_id, tin, created_at)
      VALUES (${SUPPLIER_ID}, ${TENANT_ID}, ${SUPPLIER_TIN}, NOW())`);
    await db.execute(sql`INSERT INTO business_partner_portal_business_partner (id, tenant_id, tin, created_at)
      VALUES (${SUPPLIER_WITHOUT_ADDRESS_ID}, ${TENANT_ID}, ${`ES-E2E-NOADDR-${RUN_KEY}`}, NOW())`);
    await db.execute(sql`INSERT INTO common_country (id, iso_3166_alpha_2, iso_3166_alpha_3, iso_3166_numeric)
      VALUES (${ADDRESS_COUNTRY_ID}, 'ZZ', 'ZZZ', '999')`);
    await db.execute(sql`INSERT INTO common_administrative_area_level_1 (id, country_id, code, name, slug)
      VALUES (${ADDRESS_AREA_1_ID}, ${ADDRESS_COUNTRY_ID}, ${`A1${RUN_KEY.slice(0, 6)}`}, 'E2E Region', ${`e2e-region-${RUN_KEY}`})`);
    await db.execute(sql`INSERT INTO common_administrative_area_level_2
        (id, country_id, administrative_area_level_1_id, code, name, slug)
      VALUES (${ADDRESS_AREA_2_ID}, ${ADDRESS_COUNTRY_ID}, ${ADDRESS_AREA_1_ID}, ${`A2${RUN_KEY.slice(0, 6)}`},
        'E2E Province', ${`e2e-province-${RUN_KEY}`})`);
    // The primary BILLING address is the only one the copy must take; the others are decoys. The
    // non-primary active one is inserted FIRST so it has the lower rowId: ignoring `isPrimary` would
    // pick it and fail the test.
    for (const [id, partnerId, type, isPrimary, isActive, line1] of [
      [OTHER_ADDRESS_IDS[0], SUPPLIER_ID, 'BILLING', false, true, 'Non-primary Billing 2'],
      [PRIMARY_ADDRESS_ID, SUPPLIER_ID, 'BILLING', true, true, 'Primary Billing 1'],
      [OTHER_ADDRESS_IDS[1], SUPPLIER_ID, 'BILLING', true, false, 'Inactive Billing 3'],
      [OTHER_ADDRESS_IDS[2], SUPPLIER_ID, 'SHIPPING', true, true, 'Shipping 4'],
      [randomUUID(), SUPPLIER_WITHOUT_ADDRESS_ID, 'BILLING', true, false, 'Inactive Billing 5'],
    ] as const) {
      await db.execute(sql`INSERT INTO business_partner_portal_partner_address
          (id, tenant_id, business_partner_id, type, address_line_1, address_line_2, city, postal_code,
           country_id, administrative_area_level_1_id, administrative_area_level_2_id, is_primary, is_active)
        VALUES (${id}, ${TENANT_ID}, ${partnerId}, ${type}, ${line1}, NULL, 'E2E City', '12345',
          ${ADDRESS_COUNTRY_ID}, ${ADDRESS_AREA_1_ID}, ${ADDRESS_AREA_2_ID}, ${isPrimary}, ${isActive})`);
    }
    await db.execute(sql`INSERT INTO business_partner_portal_legal_entity
        (id, code, name, tin, country_id, is_active, created_at)
      VALUES (${LEGAL_ENTITY_ID}, ${`E2E-REVIEW-${RUN_KEY}`}, 'E2E Review Legal Entity',
        ${`LE-TIN-${RUN_KEY}`}, ${COUNTRY_ID}, true, NOW())`);
    for (const [id, code, percentage] of [
      [VAT21_ID, `E2E-VAT21-${RUN_KEY}`, 21],
      [VAT10_ID, `E2E-VAT10-${RUN_KEY}`, 10],
    ] as const) {
      // The review matches taxes against the catalog of the supplier's billing-address country.
      await db.execute(sql`INSERT INTO fiscal_tax
          (id, code, name, percentage, tax_group_id, category, scope, country_id, is_active, created_at)
        VALUES (${id}, ${code}, ${code}, ${percentage}, ${TAX_GROUP_ID}, 'STANDARD_VAT', 'PURCHASES',
          ${ADDRESS_COUNTRY_ID}, true, NOW())`);
    }
    for (const [id, direction] of [
      [OUTGOING_METHOD_ID, 'OUTGOING'],
      [INCOMING_METHOD_ID, 'INCOMING'],
    ] as const) {
      await db.execute(sql`INSERT INTO business_partner_portal_payment_method
          (id, code, name, direction, created_at)
        VALUES (${id}, ${`E2E-${direction}-${RUN_KEY}`}, ${`E2E ${direction} ${RUN_KEY}`}, ${direction}, NOW())`);
    }

    // Custom-field catalog through the real tools API (one group for header and lines).
    await graphql(
      `
        mutation ($payload: ToolsCreateCustomFieldGroupInput!) {
          toolsCreateCustomFieldGroup(payload: $payload) {
            id
          }
        }
      `,
      {
        payload: {
          id: GROUP_ID,
          code: `e2eReviewGroup${RUN_KEY}`,
          labelI18n: { en: 'E2E Review Group' },
          entityTypes: [HEADER_ENTITY_TYPE, POSITION_ENTITY_TYPE],
          isTab: false,
        },
      },
    ).expect((res) => expect(res.body.errors).toBeUndefined());
    for (const [id, key] of [
      [HEADER_DEF_ID, `e2eReviewHeaderText${RUN_KEY}`],
      [LINE_DEF_ID, `e2eReviewLineText${RUN_KEY}`],
    ]) {
      await graphql(
        `
          mutation ($payload: ToolsCreateCustomFieldDefinitionInput!) {
            toolsCreateCustomFieldDefinition(payload: $payload) {
              id
            }
          }
        `,
        {
          payload: {
            id,
            key,
            groupId: GROUP_ID,
            type: 'TEXT',
            required: false,
            searchable: false,
            filterable: false,
            labelI18n: { en: key },
          },
        },
      ).expect((res) => expect(res.body.errors).toBeUndefined());
    }

    machineId = (
      await rows(
        sql`SELECT id FROM automation_state_machine_machine WHERE entity_type = ${HEADER_ENTITY_TYPE} AND field = 'stateId'`,
      )
    )[0].id as string;
    for (const state of await rows(
      sql`SELECT id, code FROM automation_state_machine_state WHERE machine_id = ${machineId}`,
    )) {
      stateIds[state.code as string] = state.id as string;
    }
  }, 120_000);

  afterAll(async () => {
    const failures: string[] = [];
    if (db) {
      const headers = sql.join(
        invoiceIds.map((id) => sql`${id}`),
        sql`, `,
      );
      const statements: SQL[] = invoiceIds.length
        ? [
            // Custom-field values of lines cascade with their position; those of the header with it.
            sql`DELETE FROM ${sql.raw(POSITION_TAX_TABLE)} WHERE purchase_invoice_position_id IN (SELECT id FROM ${sql.raw(POSITION_TABLE)} WHERE purchase_invoice_header_id IN (${headers}))`,
            sql`DELETE FROM ${sql.raw(POSITION_TABLE)} WHERE purchase_invoice_header_id IN (${headers})`,
            sql`DELETE FROM ${sql.raw(BREAKDOWN_TABLE)} WHERE purchase_invoice_header_id IN (${headers})`,
            sql`DELETE FROM ${sql.raw(TRACE_TABLE)} WHERE purchase_invoice_header_id IN (${headers})`,
            sql`DELETE FROM automation_state_machine_history WHERE item_id IN (${headers})`,
            sql`DELETE FROM ${sql.raw(HEADER_TABLE)} WHERE id IN (${headers})`,
          ]
        : [];
      statements.push(
        sql`DELETE FROM tools_custom_field_definition WHERE id IN (${HEADER_DEF_ID}, ${LINE_DEF_ID})`,
        sql`DELETE FROM tools_custom_field_group WHERE id = ${GROUP_ID}`,
        sql`DELETE FROM business_partner_portal_payment_method WHERE id IN (${OUTGOING_METHOD_ID}, ${INCOMING_METHOD_ID})`,
        sql`DELETE FROM fiscal_tax WHERE id IN (${VAT21_ID}, ${VAT10_ID})`,
        sql`DELETE FROM business_partner_portal_legal_entity WHERE id = ${LEGAL_ENTITY_ID}`,
        sql`DELETE FROM business_partner_portal_partner_address WHERE business_partner_id IN (${SUPPLIER_ID}, ${SUPPLIER_WITHOUT_ADDRESS_ID})`,
        sql`DELETE FROM business_partner_portal_business_partner WHERE id IN (${SUPPLIER_ID}, ${SUPPLIER_WITHOUT_ADDRESS_ID})`,
        sql`DELETE FROM common_administrative_area_level_2 WHERE id = ${ADDRESS_AREA_2_ID}`,
        sql`DELETE FROM common_administrative_area_level_1 WHERE id = ${ADDRESS_AREA_1_ID}`,
        sql`DELETE FROM common_country WHERE id = ${ADDRESS_COUNTRY_ID}`,
        sql`DELETE FROM iam_tenant WHERE id = ${TENANT_ID}`,
        sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`,
      );

      await deleteAccessTokenFixtures(db).catch((error: unknown) =>
        failures.push(error instanceof Error ? error.message : String(error)),
      );
      for (const statement of statements) {
        try {
          await db.execute(statement);
        } catch (error) {
          failures.push(error instanceof Error ? error.message : String(error));
        }
      }
    }

    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();

    if (failures.length > 0) {
      throw new Error(`e2e cleanup left rows behind:\n- ${failures.join('\n- ')}`);
    }
  }, 60_000);

  describe('preview', () => {
    const previewPayload = (id: string) => ({
      id,
      hasManualTaxAmounts: false,
      positions: [
        {
          id: randomUUID(),
          quantity: 1,
          unitPrice: 100,
          discountPercent: 0,
          taxes: [{ id: randomUUID(), taxId: VAT21_ID }],
        },
        {
          id: randomUUID(),
          quantity: 1,
          unitPrice: 50,
          discountPercent: 0,
          taxes: [{ id: randomUUID(), taxId: VAT10_ID }],
        },
      ],
      taxBreakdownAmounts: [],
    });

    const expectDerivedAmounts = (preview: Row) => {
      expect(preview).toMatchObject({ subtotal: 150, taxAmount: 26, totalAmount: 176 });
      expect(
        (preview.taxBreakdowns as Row[])
          .map(({ key, base, amount }) => ({ key, base, amount }))
          .sort((a, b) => String(a.key).localeCompare(String(b.key))),
      ).toEqual(
        [
          { key: VAT21_ID, base: 100, amount: 21 },
          { key: VAT10_ID, base: 50, amount: 5 },
        ].sort((a, b) => a.key.localeCompare(b.key)),
      );
      // The invoice has no extraction snapshot, so there is no read total to compare: no warning.
      expect((preview.warnings as Row[]).map(({ code }) => code)).not.toContain(
        'TOTAL_AMOUNT_MISMATCH',
      );
    };

    it('warns when the derived total differs from the total read in the extraction snapshot', async () => {
      const id = await createInvoice({ withSupplier: true });
      await db.execute(
        sql.raw(
          `UPDATE ${HEADER_TABLE} SET extracted_data = '${JSON.stringify({
            header: { totalAmount: 121 },
            positions: [],
            taxBreakdowns: [],
          })}'::jsonb WHERE id = '${id}'`,
        ),
      );

      const res = await graphql(PREVIEW, { payload: previewPayload(id) });

      expect(res.body.errors).toBeUndefined();
      const preview = res.body.data.businessPartnerPortalPreviewPurchaseInvoiceHeader;
      expect(preview.totalAmount).toBe(176);
      expect(
        (preview.warnings as Row[]).find(({ code }) => code === 'TOTAL_AMOUNT_MISMATCH')?.detail,
      ).toMatchObject({ expectedAmount: 176, readAmount: 121 });
    });

    it('warns with one DOUBT_REASON per reason and one DOUBT_ACTION per action stored in the snapshot, never from the trace', async () => {
      const id = await createInvoice();
      const doubt = {
        reasons: [
          { code: 'KEY_FIELD_MISSING', field: 'invoiceDate' },
          { code: 'NOT_RECONCILED', humanReviewReason: 'Missing the advance' },
        ],
        review: {
          reconciled: false,
          humanReviewReason: 'Missing the advance',
          actions: [
            {
              field: 'subtotal',
              kind: 'correct',
              from: '300',
              to: '261',
              evidence: ['Total 290.00'],
              explanation: 'Commission deducted',
              operation: { operands: [290, 29], operator: 'subtract', result: 261 },
            },
          ],
        },
      };
      await db.execute(
        sql.raw(
          `UPDATE ${HEADER_TABLE} SET extracted_data = '${JSON.stringify({
            header: { totalAmount: 176 },
            positions: [],
            taxBreakdowns: [],
            doubt,
          })}'::jsonb WHERE id = '${id}'`,
        ),
      );

      const res = await graphql(PREVIEW, { payload: previewPayload(id) });

      expect(res.body.errors).toBeUndefined();
      const warnings = res.body.data.businessPartnerPortalPreviewPurchaseInvoiceHeader
        .warnings as Row[];
      expect(
        warnings.filter(({ code }) => code === 'DOUBT_REASON').map(({ detail }) => detail),
      ).toEqual([
        { reason: 'KEY_FIELD_MISSING', field: 'invoiceDate' },
        { reason: 'NOT_RECONCILED', humanReviewReason: 'Missing the advance' },
      ]);
      // BR-BPP-PURCHASE-INVOICE-HEADER-082: only the change, never the evidence or the operation.
      expect(warnings.find(({ code }) => code === 'DOUBT_ACTION')?.detail).toEqual({
        field: 'subtotal',
        kind: 'correct',
        from: '300',
        to: '261',
      });
      expect(warnings.map(({ code }) => code)).not.toContain('DOUBTFUL_FIELD');
    });

    it('derives amounts, breakdown and warnings over GraphQL and writes nothing', async () => {
      const id = await createInvoice({ withSupplier: true });

      const res = await graphql(PREVIEW, { payload: previewPayload(id) });

      expect(res.body.errors).toBeUndefined();
      const preview = res.body.data.businessPartnerPortalPreviewPurchaseInvoiceHeader;
      expectDerivedAmounts(preview);
      expect(preview.positions[0].taxes[0]).toMatchObject({
        taxId: VAT21_ID,
        percentage: 21,
        amount: 21,
      });
      expect(preview.legalEntityTin.verdict).toBe('NO_VERDICT');

      expect(await positionsOf(id)).toHaveLength(0);
      expect(await breakdownsOf(id)).toHaveLength(0);
      expect(await headerOf(id)).toMatchObject({ subtotal: '100.00', tax_amount: '21.00' });
    });

    it('derives the same amounts over REST', async () => {
      const id = await createInvoice({ withSupplier: true });

      const res = await rest(
        'post',
        'business-partner-portal/purchase-invoice-header/preview',
        previewPayload(id),
      );

      expect(res.status).toBe(200);
      expectDerivedAmounts(res.body);
      expect(await positionsOf(id)).toHaveLength(0);
    });

    it('gives a supplier verdict from the read tax id and the selected supplier master', async () => {
      const id = await createInvoice();
      await db.execute(
        sql.raw(
          `UPDATE ${HEADER_TABLE} SET extracted_data = '${JSON.stringify({
            header: { supplierTin: 'ZZ-OTHER-TIN' },
            positions: [],
            taxBreakdowns: [],
          })}'::jsonb WHERE id = '${id}'`,
        ),
      );

      const res = await graphql(PREVIEW, {
        payload: { ...previewPayload(id), businessPartnerId: SUPPLIER_ID },
      });

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.businessPartnerPortalPreviewPurchaseInvoiceHeader.supplierTin).toEqual({
        verdict: 'MISMATCH',
        readTin: 'ZZ-OTHER-TIN',
        masterTin: SUPPLIER_TIN,
      });
    });
  });

  describe('save', () => {
    it('stores header, lines, line taxes, breakdown and custom fields, and runs no rules table', async () => {
      const id = await createInvoice({ withSupplier: true });
      const first = line({
        description: 'First line',
        customFieldValues: [{ definitionId: LINE_DEF_ID, value: 'line one text' }],
      });
      const second = line({
        description: 'Second line',
        unitPrice: 50,
        taxes: [{ id: randomUUID(), taxId: VAT10_ID }],
      });
      const spy = evaluationSpy();

      const res = await graphql(SAVE, {
        payload: savePayload(id, {
          supplierInvoiceNumber: `INV-${RUN_KEY}`,
          notes: 'reviewed',
          paymentMethodId: OUTGOING_METHOD_ID,
          customFieldValues: [{ definitionId: HEADER_DEF_ID, value: 'header text' }],
          positions: [first, second],
        }),
      });

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.businessPartnerPortalSavePurchaseInvoiceHeader).toMatchObject({
        id,
        supplierInvoiceNumber: `INV-${RUN_KEY}`,
        notes: 'reviewed',
        paymentMethodId: OUTGOING_METHOD_ID,
        subtotal: 150,
        taxAmount: 26,
        totalAmount: 176, // derived: subtotal + taxes, stored like them
        hasManualTaxAmounts: false,
      });

      expect(
        (await positionsOf(id)).map((row) => [row.id, row.position_number, row.description]),
      ).toEqual([
        [first.id, 1, 'First line'],
        [second.id, 2, 'Second line'],
      ]);
      expect(
        (await positionTaxesOf(id))
          .map((row) => [row.purchase_invoice_position_id, row.tax_id, Number(row.amount)])
          .sort((a, b) => String(a[1]).localeCompare(String(b[1]))),
      ).toEqual(
        [
          [first.id, VAT21_ID, 21],
          [second.id, VAT10_ID, 5],
        ].sort((a, b) => String(a[1]).localeCompare(String(b[1]))),
      );
      expect(
        (await breakdownsOf(id)).map((row) => [row.tax_id, Number(row.base), Number(row.amount)]),
      ).toEqual([
        [VAT21_ID, 100, 21],
        [VAT10_ID, 50, 5],
      ]);
      expect(
        await rows(
          sql.raw(
            `SELECT value_text FROM ${HEADER_CFV_TABLE} WHERE purchase_invoice_header_id = '${id}' AND definition_id = '${HEADER_DEF_ID}'`,
          ),
        ),
      ).toEqual([{ value_text: 'header text' }]);
      expect(
        await rows(
          sql.raw(
            `SELECT value_text FROM ${POSITION_CFV_TABLE} WHERE purchase_invoice_position_id = '${first.id}' AND definition_id = '${LINE_DEF_ID}'`,
          ),
        ),
      ).toEqual([{ value_text: 'line one text' }]);

      // A save only saves: the invoice never went to the rules engine.
      expect(spy).not.toHaveBeenCalled();
    });

    it('replaces the stored lines: updates kept ids, deletes the absent ones with their taxes and values', async () => {
      const id = await createInvoice({ withSupplier: true });
      const kept = line({ description: 'Kept line' });
      const dropped = line({
        description: 'Dropped line',
        unitPrice: 50,
        taxes: [{ id: randomUUID(), taxId: VAT10_ID }],
        customFieldValues: [{ definitionId: LINE_DEF_ID, value: 'to be dropped' }],
      });
      await graphql(SAVE, { payload: savePayload(id, { positions: [kept, dropped] }) }).expect(
        (res) => expect(res.body.errors).toBeUndefined(),
      );
      const [keptBefore] = await positionsOf(id);
      const [breakdownBefore] = await breakdownsOf(id); // VAT21 row (ordered by percentage DESC)

      const res = await graphql(SAVE, {
        payload: savePayload(id, {
          positions: [{ ...kept, description: 'Kept line, edited', unitPrice: 200 }],
        }),
      });

      expect(res.body.errors).toBeUndefined();
      const positions = await positionsOf(id);
      expect(positions).toHaveLength(1);
      expect(positions[0]).toMatchObject({ id: kept.id, description: 'Kept line, edited' });
      expect(positions[0].row_id).toBe(keptBefore.row_id); // updated in place, not recreated
      expect(await positionTaxesOf(id)).toHaveLength(1);
      expect(
        await rows(
          sql.raw(
            `SELECT 1 FROM ${POSITION_CFV_TABLE} WHERE purchase_invoice_position_id = '${dropped.id}'`,
          ),
        ),
      ).toHaveLength(0);
      const breakdowns = await breakdownsOf(id);
      expect(breakdowns).toHaveLength(1);
      expect(breakdowns[0]).toMatchObject({
        id: breakdownBefore.id,
        base: '200.00',
        amount: '42.00',
      });
      expect(await headerOf(id)).toMatchObject({ subtotal: '200.00', tax_amount: '42.00' });
    });

    it('stores the typed breakdown amount when the invoice is in manual mode', async () => {
      const id = await createInvoice();

      const res = await graphql(SAVE, {
        payload: savePayload(id, {
          hasManualTaxAmounts: true,
          positions: [line()],
          taxBreakdownAmounts: [{ key: VAT21_ID, amount: 21.5 }],
        }),
      });

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.businessPartnerPortalSavePurchaseInvoiceHeader).toMatchObject({
        hasManualTaxAmounts: true,
        subtotal: 100,
        taxAmount: 21.5,
      });
      expect((await breakdownsOf(id))[0]).toMatchObject({ base: '100.00', amount: '21.50' });
    });

    it('saves over REST and returns the saved invoice', async () => {
      const id = await createInvoice({ withSupplier: true });

      const res = await rest(
        'post',
        'business-partner-portal/purchase-invoice-header/save',
        savePayload(id, { notes: 'rest save', positions: [line()] }),
      );

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ id, notes: 'rest save', subtotal: 100, taxAmount: 21 });
      expect(await positionsOf(id)).toHaveLength(1);
    });

    it('rolls the whole save back when a line custom-field value is rejected', async () => {
      const id = await createInvoice();
      const spy = evaluationSpy();

      const res = await graphql(SAVE, {
        payload: savePayload(id, {
          notes: 'must not persist',
          positions: [
            line({
              customFieldValues: [{ definitionId: randomUUID(), value: 'unknown definition' }],
            }),
          ],
        }),
      });

      expect(res.body.errors).toBeDefined();
      expect(await positionsOf(id)).toHaveLength(0);
      expect(await breakdownsOf(id)).toHaveLength(0);
      expect(await headerOf(id)).toMatchObject({
        notes: null,
        subtotal: '100.00',
        tax_amount: '21.00',
      });
      expect(spy).not.toHaveBeenCalled();
    });

    it('never changes extractedData', async () => {
      const id = await createInvoice();
      const snapshot = {
        header: { supplierTin: 'ZZ-READ-TIN', totalAmount: 121 },
        positions: [{ description: 'as read', taxes: [] }],
        taxBreakdowns: [],
      };
      await db.execute(
        sql.raw(
          `UPDATE ${HEADER_TABLE} SET extracted_data = '${JSON.stringify(snapshot)}'::jsonb WHERE id = '${id}'`,
        ),
      );

      const res = await graphql(SAVE, {
        payload: savePayload(id, {
          notes: 'corrected',
          positions: [line({ description: 'corrected' })],
        }),
      });

      expect(res.body.errors).toBeUndefined();
      expect((await headerOf(id)).extracted_data).toEqual(snapshot);
    });

    it('does not accept extractedData in the save input', async () => {
      const id = await createInvoice();

      const res = await graphql(SAVE, {
        payload: savePayload(id, { extractedData: { forged: true } }),
      });

      expect(res.body.errors?.[0]?.message).toMatch(/extractedData/);
      expect((await headerOf(id)).extracted_data).toBeNull();
    });

    describe('edition lock and payment method', () => {
      it('answers 409 for an invoice in SENT, writes nothing and runs no rule', async () => {
        const id = await createInvoice();
        // Written on the row: the way there goes through EXTRACTED, whose entry enqueues a job.
        await db.execute(
          sql.raw(`UPDATE ${HEADER_TABLE} SET state_id = '${stateIds.SENT}' WHERE id = '${id}'`),
        );
        const spy = evaluationSpy();
        const payload = savePayload(id, { notes: 'late edit', positions: [line()] });

        const viaGraphql = await graphql(SAVE, { payload });
        const viaRest = await rest(
          'post',
          'business-partner-portal/purchase-invoice-header/save',
          payload,
        );

        expect(originalErrorOf(viaGraphql.body)).toMatchObject({
          translation: 'business-partner-portal.error.purchaseInvoiceNotEditable',
        });
        expect(viaRest.status).toBe(409);
        expect(await positionsOf(id)).toHaveLength(0);
        expect((await headerOf(id)).notes).toBeNull();
        expect(spy).not.toHaveBeenCalled();
      });

      it('answers 400 for an INCOMING payment method and writes nothing', async () => {
        const id = await createInvoice();
        const spy = evaluationSpy();
        const payload = savePayload(id, {
          notes: 'incoming method',
          paymentMethodId: INCOMING_METHOD_ID,
          positions: [line()],
        });

        const viaGraphql = await graphql(SAVE, { payload });
        const viaRest = await rest(
          'post',
          'business-partner-portal/purchase-invoice-header/save',
          payload,
        );

        expect(originalErrorOf(viaGraphql.body)).toMatchObject({
          translation: 'business-partner-portal.error.purchaseInvoicePaymentMethodMustBeOutgoing',
        });
        expect(viaRest.status).toBe(400);
        expect(await positionsOf(id)).toHaveLength(0);
        expect((await headerOf(id)).notes).toBeNull();
        expect(spy).not.toHaveBeenCalled();
      });
    });

    describe('supplier master-data copy', () => {
      it('copies once on a change, not on an untouched selector, and again on a re-selection of the same supplier', async () => {
        const id = await createInvoice();
        const save = (overrides: Record<string, unknown>) =>
          graphql(SAVE, {
            payload: savePayload(id, {
              businessPartnerId: SUPPLIER_ID,
              positions: [],
              ...overrides,
            }),
          });

        // 1. The supplier changes from none to SUPPLIER_ID: the copy runs.
        const changed = await save({});
        expect(changed.body.errors).toBeUndefined();
        expect(await headerOf(id)).toMatchObject({
          business_partner_id: SUPPLIER_ID,
          supplier_tin: SUPPLIER_TIN,
          supplier_legal_name: SUPPLIER_NAME,
        });
        const [firstTrace] = await tracesOf(id, 'SUPPLIER_DATA_COPIED');
        expect(firstTrace).toMatchObject({
          account_id: ACCOUNT_ID,
          detail: { origin: 'MANUAL_ASSIGNMENT', businessPartnerId: SUPPLIER_ID },
        });

        // 2. Same supplier, selector untouched: no copy, no new trace.
        await db.execute(
          sql.raw(`UPDATE ${HEADER_TABLE} SET supplier_tin = 'STALE-TIN' WHERE id = '${id}'`),
        );
        await save({ isSupplierSelected: false });
        expect(await tracesOf(id, 'SUPPLIER_DATA_COPIED')).toHaveLength(1);
        expect((await headerOf(id)).supplier_tin).toBe('STALE-TIN');

        // 3. Same supplier, selected again in the selector: the copy repeats and restores the master tin.
        await save({ isSupplierSelected: true });
        const traces = await tracesOf(id, 'SUPPLIER_DATA_COPIED');
        expect(traces).toHaveLength(2);
        expect(traces[1]).toMatchObject({
          account_id: ACCOUNT_ID,
          detail: { origin: 'MANUAL_ASSIGNMENT', businessPartnerId: SUPPLIER_ID },
        });
        expect((await headerOf(id)).supplier_tin).toBe(SUPPLIER_TIN);
      });

      it('copies the primary active BILLING address entirely and traces the address the invoice had', async () => {
        const id = await createInvoice();
        await db.execute(
          sql.raw(
            `UPDATE ${HEADER_TABLE} SET supplier_address_line_1 = 'OCR Street 9',
               supplier_address_line_2 = 'OCR floor', supplier_city = 'OCR City',
               supplier_postal_code = '00000', supplier_province = 'OCR Province',
               supplier_country_code = 'PT' WHERE id = '${id}'`,
          ),
        );

        const res = await graphql(SAVE, {
          payload: savePayload(id, { businessPartnerId: SUPPLIER_ID }),
        });

        expect(res.body.errors).toBeUndefined();
        // The master has no address line 2: the copy empties the invoice field instead of keeping it.
        expect(await headerOf(id)).toMatchObject({
          supplier_address_line_1: 'Primary Billing 1',
          supplier_address_line_2: null,
          supplier_city: 'E2E City',
          supplier_postal_code: '12345',
          supplier_province: 'E2E Province',
          supplier_country_code: 'ZZ',
        });
        const [trace] = await tracesOf(id, 'SUPPLIER_DATA_COPIED');
        expect((trace.detail as { fields: unknown[] }).fields).toEqual(
          expect.arrayContaining([
            { name: 'supplierAddressLine1', previous: 'OCR Street 9', next: 'Primary Billing 1' },
            { name: 'supplierAddressLine2', previous: 'OCR floor', next: null },
            { name: 'supplierCity', previous: 'OCR City', next: 'E2E City' },
            { name: 'supplierPostalCode', previous: '00000', next: '12345' },
            { name: 'supplierProvince', previous: 'OCR Province', next: 'E2E Province' },
            { name: 'supplierCountryCode', previous: 'PT', next: 'ZZ' },
          ]),
        );
      });

      it('keeps the address the invoice had when the supplier has no active BILLING address', async () => {
        const id = await createInvoice();
        await db.execute(
          sql.raw(
            `UPDATE ${HEADER_TABLE} SET supplier_address_line_1 = 'OCR Street 9',
               supplier_city = 'OCR City', supplier_country_code = 'PT' WHERE id = '${id}'`,
          ),
        );

        const res = await graphql(SAVE, {
          payload: savePayload(id, { businessPartnerId: SUPPLIER_WITHOUT_ADDRESS_ID }),
        });

        expect(res.body.errors).toBeUndefined();
        expect(await headerOf(id)).toMatchObject({
          business_partner_id: SUPPLIER_WITHOUT_ADDRESS_ID,
          supplier_address_line_1: 'OCR Street 9',
          supplier_city: 'OCR City',
          supplier_country_code: 'PT',
        });
        const [trace] = await tracesOf(id, 'SUPPLIER_DATA_COPIED');
        const names = (trace.detail as { fields: { name: string }[] }).fields.map(
          (field) => field.name,
        );
        expect(
          names.filter((name: string) => /Address|City|Postal|Province|Country/.test(name)),
        ).toEqual([]);
      });
    });
  });

  describe('retired child operations', () => {
    const REMOVED_MUTATIONS = [
      'businessPartnerPortalCreatePurchaseInvoicePosition',
      'businessPartnerPortalUpdatePurchaseInvoicePositionById',
      'businessPartnerPortalDeletePurchaseInvoicePositionById',
      'businessPartnerPortalCreatePurchaseInvoicePositionTax',
      'businessPartnerPortalUpdatePurchaseInvoicePositionTaxById',
      'businessPartnerPortalDeletePurchaseInvoicePositionTaxById',
      'businessPartnerPortalCreatePurchaseInvoiceTaxBreakdown',
      'businessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownById',
      'businessPartnerPortalDeletePurchaseInvoiceTaxBreakdownById',
    ];

    it.each(REMOVED_MUTATIONS)('GraphQL no longer exposes %s', async (name) => {
      const res = await graphql(`mutation { ${name} }`);

      expect(res.body.errors?.[0]?.message).toContain(
        `Cannot query field "${name}" on type "Mutation"`,
      );
    });

    it.each([
      'purchase-invoice-position',
      'purchase-invoice-position-tax',
      'purchase-invoice-tax-breakdown',
    ])('REST answers 404 for create, update and delete of %s', async (module) => {
      const base = `business-partner-portal/${module}`;

      expect((await rest('post', `${base}/create`, { id: randomUUID() })).status).toBe(404);
      expect((await rest('put', `${base}/update`, { id: randomUUID() })).status).toBe(404);
      expect((await rest('delete', `${base}/delete/${randomUUID()}`)).status).toBe(404);
    });
  });
});
