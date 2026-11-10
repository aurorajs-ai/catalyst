import { businessPartnerPortalBusinessPartnerTable } from '@app/business-partner-portal/business-partner/infrastructure/drizzle/business-partner-portal-drizzle-business-partner.schema.js';
import { businessPartnerPortalLegalEntityTable } from '@app/business-partner-portal/legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity.schema.js';
import { businessPartnerPortalPurchaseInvoiceHeaderTable } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.schema.js';
import { businessPartnerPortalSupplierDocumentTable } from '@app/business-partner-portal/supplier-document/infrastructure/drizzle/business-partner-portal-drizzle-supplier-document.schema.js';
import { fiscalPositionTable } from '@app/fiscal/position/infrastructure/drizzle/fiscal-drizzle-position.schema.js';
import { iamTenantTable } from '@app/iam/tenant/infrastructure/drizzle/iam-drizzle-tenant.schema.js';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
  buildInvoiceDataset,
  loadTagOf,
  type InvoiceDataset,
  type LoadStateRef,
} from './invoice-dataset.builder.js';

export const PURCHASE_INVOICE_STATE_MACHINE_ENTITY_TYPE =
  'BusinessPartnerPortalPurchaseInvoiceHeader';

const BATCH_SIZE = 500;

async function insertInBatches<TRow>(
  rows: readonly TRow[],
  insert: (batch: TRow[]) => Promise<unknown>,
): Promise<void> {
  for (let start = 0; start < rows.length; start += BATCH_SIZE) {
    await insert(rows.slice(start, start + BATCH_SIZE));
  }
}

/** The states of the invoice state machine, which the app seeds at boot. */
export async function readInvoiceStates(db: NodePgDatabase): Promise<LoadStateRef[]> {
  const { rows } = await db.execute<{ id: string; code: string }>(sql`
    SELECT s.id, s.code
    FROM automation_state_machine_state s
    JOIN automation_state_machine_machine m ON m.id = s.machine_id
    WHERE m.entity_type = ${PURCHASE_INVOICE_STATE_MACHINE_ENTITY_TYPE} AND m.field = 'stateId'
    ORDER BY s.code
  `);

  if (rows.length === 0) {
    throw new Error(
      `No states found for the "${PURCHASE_INVOICE_STATE_MACHINE_ENTITY_TYPE}" state machine: boot the application on this database first so it seeds the machine.`,
    );
  }

  return rows;
}

/**
 * Bulk-inserts a tagged dataset: reference rows first, then invoice headers and their supplier
 * documents. Reference rows are created (never reused) so the run is independent of what the
 * database copy happens to hold. `invoice_number` is left to its trigger (DEFAULT is replaced by
 * the trigger before the NOT NULL check).
 */
export async function seedPurchaseInvoices(
  db: NodePgDatabase,
  options: { count: number; runKey: string; seed?: number },
): Promise<InvoiceDataset> {
  const states = await readInvoiceStates(db);
  const dataset = buildInvoiceDataset({
    ...options,
    states,
    today: new Date().toISOString().slice(0, 10),
  });

  await insertInBatches(dataset.tenants, (batch) => db.insert(iamTenantTable).values(batch));
  await insertInBatches(dataset.fiscalPositions, (batch) =>
    db.insert(fiscalPositionTable).values(batch),
  );
  await insertInBatches(dataset.legalEntities, (batch) =>
    db.insert(businessPartnerPortalLegalEntityTable).values(batch),
  );
  await insertInBatches(dataset.businessPartners, (batch) =>
    db.insert(businessPartnerPortalBusinessPartnerTable).values(batch),
  );
  await insertInBatches(dataset.invoices, (batch) =>
    db
      .insert(businessPartnerPortalPurchaseInvoiceHeaderTable)
      .values(batch.map((invoice) => ({ ...invoice, invoiceNumber: sql`default` }))),
  );
  await insertInBatches(dataset.supplierDocuments, (batch) =>
    db.insert(businessPartnerPortalSupplierDocumentTable).values(batch),
  );

  // Without fresh planner statistics a run measured right after the bulk insert depends on
  // whether autovacuum happened to pass; production tables always carry them.
  await db.execute(
    sql`ANALYZE ${businessPartnerPortalPurchaseInvoiceHeaderTable}, ${businessPartnerPortalSupplierDocumentTable}, ${businessPartnerPortalLegalEntityTable}, ${businessPartnerPortalBusinessPartnerTable}`,
  );

  return dataset;
}

/** Deletes exactly the rows tagged with `runKey`, children first. */
export async function cleanupPurchaseInvoices(db: NodePgDatabase, runKey: string): Promise<void> {
  const tag = loadTagOf(runKey);
  const like = `${tag}-%`;

  await db.execute(sql`DELETE FROM business_partner_portal_supplier_document WHERE notes = ${tag}`);
  await db.execute(
    sql`DELETE FROM business_partner_portal_purchase_invoice_header WHERE meta->>'loadHarness' = ${runKey}`,
  );
  await db.execute(
    sql`DELETE FROM business_partner_portal_business_partner WHERE external_id LIKE ${like}`,
  );
  await db.execute(sql`DELETE FROM business_partner_portal_legal_entity WHERE code LIKE ${like}`);
  await db.execute(sql`DELETE FROM fiscal_position WHERE code LIKE ${like}`);
  await db.execute(sql`DELETE FROM iam_tenant WHERE code LIKE ${like}`);
}
