/**
 * E2E — the ENCRYPTED custom fields step 1 reads (change `add-agent-manager`, task 7.2).
 *
 * Runs the real extraction worker over the real `AppModule`, then a test case and a battery of the
 * same invoice, and searches every table for the values read. The provider and the stored file are
 * fakes, so no call leaves the machine.
 */
import { BUSINESS_PARTNER_PORTAL_INVOICE_STEP_ONE_AGENT as AGENT } from '@app/business-partner-portal/agents/index.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdHandler } from '@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.handler.js';
import { businessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueTable } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header-custom-field-value.schema.js';
import { BusinessPartnerPortalSupplierDocumentExtractionWorker } from '@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.js';
import type { ToolsAgentProviderRequest } from '@app/tools/agent/domain/index.js';
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from '@aurorajs.dev/core-back';
import { STORAGE_ACCOUNT_FILE_MANAGER } from '@bridges/storage-account/file-manager/index.js';
import { TOOLS_AGENT_RUNNER, type IToolsAgentRunner } from '@bridges/tools/agent/index.js';
import {
  TOOLS_CUSTOM_FIELD_SEEDER,
  type IToolsCustomFieldSeeder,
} from '@bridges/tools/custom-field/index.js';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { bootAgentApp, FakeAgentProvider } from '../tools/agent.fixture.js';

const RUN_KEY = randomUUID().slice(0, 8);
const TESTER_ID = randomUUID();
const HEADER_KEY = `pin${RUN_KEY}`;
const LINE_KEY = `lot${RUN_KEY}`;
const PLAIN_KEY = `po${RUN_KEY}`;
const HEADER_SECRET = `sentinel-header-${RUN_KEY}`;
const LINE_SECRET = `sentinel-line-${RUN_KEY}`;
const GROUP_ID = randomUUID();
const DOCUMENT_ID = randomUUID();
const INVOICE_NUMBER = `F-${RUN_KEY}`;

const EXTRA_FIELDS = [
  { name: HEADER_KEY, value: HEADER_SECRET },
  { name: PLAIN_KEY, value: 'PO-1' },
  { name: LINE_KEY, value: LINE_SECRET },
  // The model can misspell the name of a field.
  { name: HEADER_KEY.toUpperCase(), value: HEADER_SECRET },
];

const ANSWER = {
  classification: { isInvoice: true, needsReview: false, reviewReason: '' },
  header: {
    supplierTaxId: 'B00000000',
    supplierName: 'Supplier',
    supplierAddress: null,
    customerTaxId: '',
    invoiceNumber: INVOICE_NUMBER,
    invoiceDate: '2026-01-02',
    dueDate: '',
    paymentTerms: '',
    currencyCode: 'EUR',
    subtotal: 100,
    totalTax: 21,
    total: 121,
  },
  lines: [
    {
      description: 'Item',
      quantity: 1,
      unitPrice: 100,
      discountAmount: 0,
      discountPercent: 0,
      amount: 100,
      taxRate: 21,
      printedCount: 1,
    },
  ],
  taxes: [{ kind: 'TAX', rate: 21, taxableAmount: 100, taxAmount: 21 }],
  extraFields: EXTRA_FIELDS,
};

class InvoiceProvider extends FakeAgentProvider {
  override readonly name: string = 'anthropic';
  override readonly capabilities = {
    documents: true,
    streaming: true,
    deferred: true,
    effortLevels: ['low', 'medium', 'high', 'xhigh', 'max'],
  };

  override async generate(request: ToolsAgentProviderRequest) {
    this.calls.push(request);
    return {
      text: JSON.stringify(ANSWER),
      model: request.model,
      usage: { inputTokens: 1, outputTokens: 1 },
    };
  }
}

describe('ENCRYPTED extra fields of step 1 (e2e)', () => {
  const provider = new InvoiceProvider();
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let tokens: Map<string, string>;
  let close: () => Promise<void>;

  const rows = async (query: ReturnType<typeof sql>) =>
    (await db.execute<Record<string, any>>(query)).rows;

  /** Every row of every table that holds the value: the plaintext must be in none. */
  const tablesHolding = async (value: string) => {
    const found: string[] = [];
    for (const { tablename } of await rows(
      sql`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`,
    )) {
      const [row] = await rows(sql`
        SELECT 1 FROM ${sql.identifier(tablename)} t WHERE strpos(t::text, ${value}) > 0 LIMIT 1
      `);
      if (row) found.push(tablename);
    }
    return found;
  };

  const inSystemContext = <T>(fn: () => Promise<T>): Promise<T> =>
    RequestContext.run(
      {
        correlationId: `e2e-encrypted-${RUN_KEY}`,
        actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.SYSTEM, id: 'e2e.encrypted-extra-fields' },
        impersonatedBy: null,
        tenants: [],
      },
      fn,
    );

  beforeAll(async () => {
    const overrides = vi.spyOn(Test, 'createTestingModule');
    const createTestingModule = Test.createTestingModule.bind(Test);
    overrides.mockImplementationOnce((metadata, options) =>
      createTestingModule(metadata, options)
        .overrideProvider(STORAGE_ACCOUNT_FILE_MANAGER)
        .useValue({ readFile: async () => Buffer.from('%PDF'), deleteFile: async () => undefined }),
    );
    ({ app, db, tokens, close } = await bootAgentApp([provider], {
      [TESTER_ID]: ['tools.agentBatteryRun.start'],
    }));
    overrides.mockRestore();

    await inSystemContext(() =>
      app.get<IToolsCustomFieldSeeder>(TOOLS_CUSTOM_FIELD_SEEDER, { strict: false }).seedGroup(
        {
          id: GROUP_ID,
          code: `e2e-${RUN_KEY}`,
          isTab: false,
          entityTypes: [
            'BusinessPartnerPortalPurchaseInvoiceHeader',
            'BusinessPartnerPortalPurchaseInvoicePosition',
          ],
        },
        [
          [HEADER_KEY, 'ENCRYPTED'],
          [LINE_KEY, 'ENCRYPTED'],
          [PLAIN_KEY, 'TEXT'],
        ].map(([key, type]) => ({
          id: randomUUID(),
          groupId: GROUP_ID,
          key: key!,
          type: type as never,
          required: false,
          searchable: false,
          filterable: false,
        })),
      ),
    );
    await db.execute(sql`
      INSERT INTO business_partner_portal_supplier_document
        (id, reception_channel, status, file, created_at, updated_at)
      VALUES (${DOCUMENT_ID}, 'PORTAL', 'UPLOADED', ${JSON.stringify({
        filename: 'invoice.pdf',
        mimetype: 'application/pdf',
        relativePathSegments: ['e2e'],
        visibility: 'private',
      })}::jsonb, NOW(), NOW())
    `);
  }, 120_000);

  afterAll(async () => {
    if (!db) return;
    const major = sql`SELECT m.id FROM tools_agent_major m JOIN tools_agent a ON a.id = m.agent_id
      WHERE a.code = ${AGENT.code} AND a.bounded_context = ${AGENT.boundedContext}`;
    await db.execute(sql`DELETE FROM tools_agent_battery_run WHERE major_id IN (${major})`);
    await db.execute(sql`DELETE FROM tools_agent_case WHERE major_id IN (${major})`);
    await db.execute(
      sql`DELETE FROM tools_agent_version WHERE major_id IN (${major}) AND minor = 99`,
    );
    await db.execute(sql`DELETE FROM tools_custom_field_definition WHERE group_id = ${GROUP_ID}`);
    await db.execute(sql`DELETE FROM tools_custom_field_group WHERE id = ${GROUP_ID}`);
    await close();
  });

  it('reads them and keeps their values only as ciphertext', async () => {
    await inSystemContext(() =>
      app
        .get(BusinessPartnerPortalSupplierDocumentExtractionWorker, { strict: false })
        .extract(DOCUMENT_ID),
    );

    for (const key of [HEADER_KEY, PLAIN_KEY, LINE_KEY]) {
      expect(provider.calls[0]!.text).toContain(key);
    }
    const [document] = await rows(sql`
      SELECT ocr_data, purchase_invoice_header_id AS invoice_id
      FROM business_partner_portal_supplier_document WHERE id = ${DOCUMENT_ID}
    `);
    expect(document.ocr_data.extraFields).toEqual([{ name: PLAIN_KEY, value: 'PO-1' }]);
    const [invoice] = await rows(sql`
      SELECT extracted_data FROM business_partner_portal_purchase_invoice_header
      WHERE id = ${document.invoice_id}
    `);
    expect(invoice.extracted_data.extraFields).toEqual([{ name: PLAIN_KEY, value: 'PO-1' }]);

    // The same invoice as a test case, and the battery of a candidate over it.
    await app.get<IToolsAgentRunner>(TOOLS_AGENT_RUNNER, { strict: false }).createCase(AGENT, {
      name: `e2e-${RUN_KEY}`,
      input: {
        document: {
          content: Buffer.alloc(0),
          mediaType: 'application/pdf',
          reference: DOCUMENT_ID,
        },
        extraFieldNames: [HEADER_KEY, PLAIN_KEY, LINE_KEY],
        legalEntityTin: null,
      } as never,
      expectedValues: { extraFields: EXTRA_FIELDS },
    });
    const [active] = await rows(sql`
      SELECT v.id, v.major_id FROM tools_agent_version v
      JOIN tools_agent_major m ON m.id = v.major_id JOIN tools_agent a ON a.id = m.agent_id
      WHERE a.code = ${AGENT.code} AND a.bounded_context = ${AGENT.boundedContext}
        AND v.status = 'ACTIVE'
    `);
    const draftId = randomUUID();
    await db.execute(sql`
      INSERT INTO tools_agent_version (id, major_id, minor, status, provider, model, effort,
        max_tokens, system_prompt, message_template, descriptions, created_at, updated_at)
      SELECT ${draftId}, major_id, 99, 'DRAFT', provider, model, effort, max_tokens,
        system_prompt, message_template, descriptions, NOW(), NOW()
      FROM tools_agent_version WHERE id = ${active.id}
    `);
    const batteryRunId = randomUUID();
    const started = await request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${tokens.get(TESTER_ID)}`)
      .send({
        query: `mutation ($payload: ToolsStartAgentBatteryRunInput!) {
          toolsStartAgentBatteryRun(payload: $payload)
        }`,
        variables: { payload: { id: batteryRunId, candidateVersionId: draftId } },
      });
    expect(started.body.errors).toBeUndefined();
    await vi.waitFor(
      async () => {
        const [battery] = await rows(
          sql`SELECT status FROM tools_agent_battery_run WHERE id = ${batteryRunId}`,
        );
        expect(battery.status).toBe('COMPLETED');
      },
      { timeout: 20_000, interval: 100 },
    );

    const results = await rows(sql`
      SELECT output, hits, error FROM tools_agent_battery_result
      WHERE battery_run_id = ${batteryRunId}
    `);
    expect(results).toHaveLength(2);
    for (const result of results) {
      expect(result.error).toBeNull();
      expect(result.output.extraFields).toEqual([{ name: PLAIN_KEY, value: 'PO-1' }]);
      expect(Object.values(result.hits)).not.toContain(false);
    }

    expect(await tablesHolding('PO-1')).toEqual(
      expect.arrayContaining(['tools_agent_run', 'tools_agent_case', 'tools_agent_battery_result']),
    );
    expect(await tablesHolding(HEADER_SECRET)).toEqual([]);
    expect(await tablesHolding(LINE_SECRET)).toEqual([]);
    // The header value was stored all the same, as ciphertext.
    const stored = await rows(sql`
      SELECT v.value_encrypted FROM ${businessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueTable} v
      JOIN tools_custom_field_definition d ON d.id = v.definition_id
      WHERE v.purchase_invoice_header_id = ${document.invoice_id} AND d.key = ${HEADER_KEY}
    `);
    expect(stored).toEqual([{ value_encrypted: expect.any(String) }]);

    // Deleting the invoice leaves no content of the runs that read its document.
    const runsOfDocument = () =>
      rows(sql`SELECT id FROM tools_agent_run WHERE strpos(input::text, ${DOCUMENT_ID}) > 0`);
    const [run] = await runsOfDocument();
    expect(run).toBeDefined();
    await inSystemContext(() =>
      app
        .get(BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdHandler, { strict: false })
        .main(document.invoice_id),
    );
    expect(await runsOfDocument()).toEqual([]);
    expect(await rows(sql`SELECT output FROM tools_agent_run WHERE id = ${run.id}`)).toEqual([
      { output: null },
    ]);
  });
});
