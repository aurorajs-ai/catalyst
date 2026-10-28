import { buildInvoiceDataset, loadTagOf } from './invoice-dataset.builder.js';

const STATES = [
  { id: 'a0000000-0000-4000-8000-000000000001', code: 'RECEIVED' },
  { id: 'a0000000-0000-4000-8000-000000000002', code: 'IN_REVIEW' },
  { id: 'a0000000-0000-4000-8000-000000000003', code: 'APPROVED' },
  { id: 'a0000000-0000-4000-8000-000000000004', code: 'SENT' },
];

const options = { count: 2000, runKey: 'k1', states: STATES, today: '2026-10-28', seed: 7 };

describe('buildInvoiceDataset', () => {
  const dataset = buildInvoiceDataset(options);

  it('builds exactly the requested number of invoices, each with its own supplier document', () => {
    expect(dataset.invoices).toHaveLength(2000);
    expect(dataset.supplierDocuments).toHaveLength(2000);
    for (const [index, invoice] of dataset.invoices.entries()) {
      expect(dataset.supplierDocuments[index].purchaseInvoiceHeaderId).toBe(invoice.id);
    }
  });

  it('is deterministic for a seed and different for another', () => {
    expect(buildInvoiceDataset(options)).toEqual(dataset);
    const other = buildInvoiceDataset({ ...options, seed: 8 });
    expect(other.invoices.map((invoice) => invoice.totalAmount)).not.toEqual(
      dataset.invoices.map((invoice) => invoice.totalAmount),
    );
  });

  it('derives the seed from the runKey: other runs get disjoint ids, the same run the same ids', () => {
    const withoutSeed = { count: 200, states: STATES, today: '2026-10-28' };
    const idsOf = (runKey: string) => {
      const built = buildInvoiceDataset({ ...withoutSeed, runKey });

      return [...built.invoices, ...built.supplierDocuments, ...built.tenants].map((row) => row.id);
    };
    const first = idsOf('run-a');
    const second = new Set(idsOf('run-b'));

    expect(idsOf('run-a')).toEqual(first);
    expect(first.some((id) => second.has(id))).toBe(false);
  });

  it('never sets invoiceNumber: a database trigger generates it', () => {
    expect(dataset.invoices.every((invoice) => !('invoiceNumber' in invoice))).toBe(true);
  });

  it('gives every row a unique id', () => {
    const ids = [
      ...dataset.invoices,
      ...dataset.supplierDocuments,
      ...dataset.businessPartners,
      ...dataset.tenants,
      ...dataset.legalEntities,
      ...dataset.fiscalPositions,
    ].map((row) => row.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('references only reference rows and states that exist', () => {
    const legalEntityIds = new Set(dataset.legalEntities.map((row) => row.id));
    const partnerIds = new Set(dataset.businessPartners.map((row) => row.id));
    const fiscalPositionIds = new Set(dataset.fiscalPositions.map((row) => row.id));
    const stateIds = new Set(STATES.map((state) => state.id));

    for (const invoice of dataset.invoices) {
      expect(legalEntityIds.has(invoice.legalEntityId)).toBe(true);
      expect(partnerIds.has(invoice.businessPartnerId)).toBe(true);
      expect(fiscalPositionIds.has(invoice.fiscalPositionId)).toBe(true);
      expect(stateIds.has(invoice.stateId)).toBe(true);
    }
    const tenantIds = new Set(dataset.tenants.map((row) => row.id));
    expect(dataset.businessPartners.every((partner) => tenantIds.has(partner.tenantId))).toBe(true);
  });

  it('spreads the invoices over several legal entities, partners, fiscal positions and every state', () => {
    const distinct = (pick: (invoice: (typeof dataset.invoices)[number]) => string) =>
      new Set(dataset.invoices.map(pick)).size;

    expect(distinct((invoice) => invoice.legalEntityId)).toBeGreaterThan(1);
    expect(distinct((invoice) => invoice.businessPartnerId)).toBeGreaterThan(1);
    expect(distinct((invoice) => invoice.fiscalPositionId)).toBeGreaterThan(1);
    expect(distinct((invoice) => invoice.stateId)).toBe(STATES.length);
  });

  it('spreads invoice dates over the 24 months before today, never in the future', () => {
    const dates = dataset.invoices.map((invoice) => invoice.invoiceDate).sort();

    expect(dates[0] >= '2024-10-28').toBe(true);
    expect(dates[dates.length - 1] <= '2026-10-28').toBe(true);
    expect(new Set(dates.map((date) => date.slice(0, 7))).size).toBeGreaterThanOrEqual(20);
    for (const invoice of dataset.invoices) {
      expect(invoice.invoiceDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(invoice.dueDate >= invoice.invoiceDate).toBe(true);
    }
  });

  it('varies the amounts and keeps subtotal + tax - discount = total with two decimals', () => {
    const totals = dataset.invoices.map((invoice) => Number(invoice.totalAmount));

    expect(Math.max(...totals) / Math.min(...totals)).toBeGreaterThan(50);
    for (const invoice of dataset.invoices) {
      expect(invoice.totalAmount).toMatch(/^\d+\.\d{2}$/);
      expect(
        Number(invoice.subtotal) + Number(invoice.taxAmount) - Number(invoice.discountAmount),
      ).toBeCloseTo(Number(invoice.totalAmount), 2);
    }
  });

  it('tags every row it creates so a cleanup can find exactly its own rows', () => {
    const tag = loadTagOf('k1');

    expect(dataset.invoices.every((invoice) => invoice.meta.loadHarness === 'k1')).toBe(true);
    expect(dataset.supplierDocuments.every((doc) => doc.notes === tag)).toBe(true);
    expect(dataset.businessPartners.every((row) => row.externalId.startsWith(tag))).toBe(true);
    expect(dataset.tenants.every((row) => row.code.startsWith(tag))).toBe(true);
    expect(dataset.legalEntities.every((row) => row.code.startsWith(tag))).toBe(true);
    expect(dataset.fiscalPositions.every((row) => row.code.startsWith(tag))).toBe(true);
  });

  it('keeps the unique supplier document numbers unique', () => {
    const numbers = dataset.supplierDocuments.map((doc) => doc.documentNumber);

    expect(new Set(numbers).size).toBe(numbers.length);
  });

  it('refuses a count below one and an empty state list', () => {
    expect(() => buildInvoiceDataset({ ...options, count: 0 })).toThrow(/count/);
    expect(() => buildInvoiceDataset({ ...options, states: [] })).toThrow(/state/);
  });
});
