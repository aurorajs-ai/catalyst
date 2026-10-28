/**
 * Pure builder of the rows the list load spec seeds: no database, no clock, no randomness beyond
 * its seed, so the same options always produce the same dataset and the unit spec can pin it.
 *
 * What it builds, and why each table exists:
 * - invoice headers: the table under test.
 * - supplier documents, one per invoice: the list searches `supplierDocument.documentNumber`
 *   through an EXISTS subquery, which is only realistic when that table has the same volume.
 * - business partners (+ their tenants, which hold the displayed name), legal entities and fiscal
 *   positions: the relations the list loads and filters by.
 * Positions and taxes are NOT built: the list neither loads nor filters by them.
 *
 * Every row carries the run tag (`LOAD-<runKey>`) so a cleanup deletes exactly this run's rows. The
 * tag sits in searchable columns too (`supplierInvoiceNumber`, `supplierDocument.documentNumber`);
 * the free-text scenario searches a tenant-name word instead, so the tag does not distort it.
 * Without an explicit `seed`, the PRNG seed derives from `runKey`: ids differ per run.
 */

export interface LoadStateRef {
  id: string;
  code: string;
}

export interface InvoiceDatasetOptions {
  count: number;
  runKey: string;
  states: readonly LoadStateRef[];
  /** `YYYY-MM-DD`; invoice dates spread over the 24 months before it. */
  today: string;
  seed?: number;
  legalEntityCount?: number;
  businessPartnerCount?: number;
  fiscalPositionCount?: number;
}

export interface TenantRow {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
}

export interface FiscalPositionRow {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
}

export interface LegalEntityRow {
  id: string;
  code: string;
  name: string;
  legalName: string;
  tin: string;
  /** No foreign key: a bare id is enough. */
  countryId: string;
  isActive: boolean;
}

export interface BusinessPartnerRow {
  id: string;
  tenantId: string;
  externalId: string;
  tin: string;
  purchasesFiscalPositionId: string;
}

export interface InvoiceRow {
  id: string;
  businessPartnerId: string;
  legalEntityId: string;
  fiscalPositionId: string;
  supplierLegalName: string;
  supplierTin: string;
  supplierInvoiceNumber: string;
  legalEntityLegalName: string;
  legalEntityTin: string;
  invoiceDate: string;
  registrationDate: string;
  receivedDate: string;
  dueDate: string;
  stateId: string;
  issues: string[];
  subtotal: string;
  taxAmount: string;
  discountAmount: string;
  totalAmount: string;
  paidAmount: string;
  currencyCode: string;
  paymentTermDays: number;
  meta: { loadHarness: string };
  createdAt: string;
  updatedAt: string;
}

export interface SupplierDocumentRow {
  id: string;
  tenantId: string;
  businessPartnerId: string;
  legalEntityId: string;
  receptionChannel: string;
  documentNumber: string;
  documentType: string;
  status: string;
  classification: string;
  purchaseInvoiceHeaderId: string;
  supplierInvoiceNumber: string;
  supplierInvoiceDate: string;
  supplierInvoiceAmount: string;
  currencyCode: string;
  retryCount: number;
  isArchived: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceDataset {
  tenants: TenantRow[];
  fiscalPositions: FiscalPositionRow[];
  legalEntities: LegalEntityRow[];
  businessPartners: BusinessPartnerRow[];
  invoices: InvoiceRow[];
  supplierDocuments: SupplierDocumentRow[];
}

/** Prefix every row of a run carries; cleanup matches on it. */
export const loadTagOf = (runKey: string): string => `LOAD-${runKey}`;

const MONTHS_SPREAD = 24;
const DAY_MS = 86_400_000;
const TAX_RATES = [0.21, 0.21, 0.21, 0.1, 0.04];
const PAYMENT_TERMS_DAYS = [30, 30, 60, 90];
const COMPANY_WORDS = [
  'Alpha',
  'Iberia',
  'Norte',
  'Mediterranea',
  'Atlantica',
  'Castilla',
  'Levante',
];
const COMPANY_KINDS = ['Suministros', 'Logistica', 'Servicios', 'Industrial', 'Comercial'];

type Random = () => number;

/** mulberry32: tiny seeded PRNG, enough for a reproducible spread. */
function createRandom(seed: number): Random {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);

    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** FNV-1a 32-bit: each runKey gets its own seed, so a leftover run's primary keys do not collide. */
function hashString(value: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index++) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 0x01000193);
  }

  return hash >>> 0;
}

function uuidFrom(random: Random): string {
  const hex = (length: number): string =>
    Array.from({ length }, () => Math.floor(random() * 16).toString(16)).join('');

  return `${hex(8)}-${hex(4)}-4${hex(3)}-${(8 + Math.floor(random() * 4)).toString(16)}${hex(3)}-${hex(12)}`;
}

/** Skewed pick: item 0 is the most frequent (weight 1/(i+1)), like a few big customers. */
function createSkewedPicker<T>(items: readonly T[], random: Random): () => T {
  const weights = items.map((_, index) => 1 / (index + 1));
  const total = weights.reduce((sum, weight) => sum + weight, 0);

  return () => {
    let threshold = random() * total;
    for (const [index, weight] of weights.entries()) {
      threshold -= weight;
      if (threshold <= 0) {
        return items[index];
      }
    }

    return items[items.length - 1];
  };
}

const money = (cents: number): string => (cents / 100).toFixed(2);

function addDays(date: string, days: number, cap: string): string {
  const shifted = new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);

  return shifted > cap ? cap : shifted;
}

export function buildInvoiceDataset(options: InvoiceDatasetOptions): InvoiceDataset {
  const { count, runKey, states, today } = options;
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError(`count must be an integer >= 1, got ${count}`);
  }
  if (states.length === 0) {
    throw new RangeError('At least one state is required to place the invoices in');
  }

  const random = createRandom(options.seed ?? hashString(runKey));
  const tag = loadTagOf(runKey);
  const sortedStates = [...states].sort((a, b) => a.code.localeCompare(b.code));
  const earliest = new Date(Date.parse(`${today}T00:00:00Z`));
  earliest.setUTCMonth(earliest.getUTCMonth() - MONTHS_SPREAD);
  const spreadDays = Math.round((Date.parse(`${today}T00:00:00Z`) - earliest.getTime()) / DAY_MS);

  const tenants: TenantRow[] = [];
  const businessPartners: BusinessPartnerRow[] = [];
  const fiscalPositions: FiscalPositionRow[] = Array.from(
    { length: options.fiscalPositionCount ?? 3 },
    (_, index) => ({
      id: uuidFrom(random),
      code: `${tag}-FP${index}`,
      name: `LOAD Fiscal position ${index + 1}`,
      isActive: true,
    }),
  );
  const legalEntities: LegalEntityRow[] = Array.from(
    { length: options.legalEntityCount ?? 5 },
    (_, index) => ({
      id: uuidFrom(random),
      code: `${tag}-LE${index}`,
      name: `LOAD Entity ${index + 1}`,
      legalName: `LOAD Entity ${index + 1} S.L.`,
      tin: `B9${String(index).padStart(7, '0')}`,
      countryId: uuidFrom(random),
      isActive: true,
    }),
  );

  const partnerTotal = options.businessPartnerCount ?? 12;
  for (let index = 0; index < partnerTotal; index++) {
    const tenantId = uuidFrom(random);
    tenants.push({
      id: tenantId,
      name: `${COMPANY_WORDS[index % COMPANY_WORDS.length]} ${COMPANY_KINDS[index % COMPANY_KINDS.length]} ${index + 1}`,
      code: `${tag}-T${index}`,
      isActive: true,
    });
    businessPartners.push({
      id: uuidFrom(random),
      tenantId,
      externalId: `${tag}-BP${index}`,
      tin: `A8${String(index).padStart(7, '0')}`,
      purchasesFiscalPositionId: fiscalPositions[index % fiscalPositions.length].id,
    });
  }

  const pickState = createSkewedPicker(sortedStates, random);
  const pickLegalEntity = createSkewedPicker(legalEntities, random);
  const pickPartner = createSkewedPicker(businessPartners, random);
  const tenantNameById = new Map(tenants.map((tenant) => [tenant.id, tenant.name]));

  const invoices: InvoiceRow[] = [];
  const supplierDocuments: SupplierDocumentRow[] = [];

  for (let index = 0; index < count; index++) {
    const partner = pickPartner();
    const legalEntity = pickLegalEntity();
    const invoiceDate = addDays(today, -Math.floor(random() * spreadDays), today);
    const paymentTermDays = PAYMENT_TERMS_DAYS[Math.floor(random() * PAYMENT_TERMS_DAYS.length)];
    // Cubing the uniform draw makes most invoices small and a few very large, like real ones.
    const subtotalCents = Math.round((20 + random() ** 3 * 25_000) * 100);
    const taxCents = Math.round(subtotalCents * TAX_RATES[Math.floor(random() * TAX_RATES.length)]);
    const supplierInvoiceNumber = `${tag}-SI-${String(index).padStart(6, '0')}`;
    const timestamp = `${addDays(invoiceDate, 1, today)}T09:00:00.000Z`;
    const id = uuidFrom(random);

    invoices.push({
      id,
      businessPartnerId: partner.id,
      legalEntityId: legalEntity.id,
      fiscalPositionId: partner.purchasesFiscalPositionId,
      supplierLegalName: tenantNameById.get(partner.tenantId) ?? '',
      supplierTin: partner.tin,
      supplierInvoiceNumber,
      legalEntityLegalName: legalEntity.legalName,
      legalEntityTin: legalEntity.tin,
      invoiceDate,
      registrationDate: addDays(invoiceDate, 1, today),
      receivedDate: addDays(invoiceDate, 1, today),
      dueDate: addDays(invoiceDate, paymentTermDays, '9999-12-31'),
      stateId: pickState().id,
      issues: [],
      subtotal: money(subtotalCents),
      taxAmount: money(taxCents),
      discountAmount: '0.00',
      totalAmount: money(subtotalCents + taxCents),
      paidAmount: '0.00',
      currencyCode: 'EUR',
      paymentTermDays,
      meta: { loadHarness: runKey },
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    supplierDocuments.push({
      id: uuidFrom(random),
      tenantId: partner.tenantId,
      businessPartnerId: partner.id,
      legalEntityId: legalEntity.id,
      receptionChannel: 'EMAIL',
      documentNumber: `${tag}-DOC-${String(index).padStart(6, '0')}`,
      documentType: 'INVOICE',
      status: 'LINKED',
      classification: 'INVOICE',
      purchaseInvoiceHeaderId: id,
      supplierInvoiceNumber,
      supplierInvoiceDate: invoiceDate,
      supplierInvoiceAmount: money(subtotalCents + taxCents),
      currencyCode: 'EUR',
      retryCount: 0,
      isArchived: false,
      notes: tag,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  return { tenants, fiscalPositions, legalEntities, businessPartners, invoices, supplierDocuments };
}
