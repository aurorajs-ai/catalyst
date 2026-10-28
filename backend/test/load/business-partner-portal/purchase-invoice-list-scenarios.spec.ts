import {
  PAGINATE_PURCHASE_INVOICE_HEADERS_QUERY,
  PURCHASE_INVOICE_LIST_RELATIONS,
  buildListScenarios,
} from './purchase-invoice-list-scenarios.js';

const scenarios = buildListScenarios({
  stateName: 'Received',
  legalEntityName: 'LOAD Entity 1',
  total: 5000,
  searchTerm: 'acme',
});
const byName = (name: string) => {
  const found = scenarios.find((scenario) => scenario.name === name);
  if (!found) throw new Error(`no scenario ${name}`);
  return found;
};

describe('purchase invoice list scenarios', () => {
  it('uses the document the frontend sends', () => {
    expect(PAGINATE_PURCHASE_INVOICE_HEADERS_QUERY).toContain(
      'query BusinessPartnerPortalPaginatePurchaseInvoiceHeaders',
    );
    expect(PAGINATE_PURCHASE_INVOICE_HEADERS_QUERY).toContain('$query: QueryStatementInput');
    expect(PAGINATE_PURCHASE_INVOICE_HEADERS_QUERY).toContain('$constraint: QueryStatementInput');
    expect(PAGINATE_PURCHASE_INVOICE_HEADERS_QUERY).toMatch(/total\s+rows\s+count/);
  });

  it('default page: frontend default order, first page of 10, relations, constraint mirroring them', () => {
    const { variables } = byName('default page');

    expect(variables.query).toEqual({
      where: undefined,
      order: [{ field: 'rowId', dir: 'desc' }],
      offset: 0,
      limit: 10,
      relations: PURCHASE_INVOICE_LIST_RELATIONS,
    });
    expect(variables.constraint).toEqual({
      where: undefined,
      relations: PURCHASE_INVOICE_LIST_RELATIONS,
    });
  });

  it('filter by state: an equals filter nested under the state relation', () => {
    const { variables } = byName('filter by state');

    expect(variables.query.where).toEqual({ state: { name: { eq: 'Received' } } });
    expect(variables.constraint?.where).toEqual(variables.query.where);
  });

  it('filter by legal entity: an equals filter nested under the legal entity relation', () => {
    expect(byName('filter by legal entity').variables.query.where).toEqual({
      legalEntity: { name: { eq: 'LOAD Entity 1' } },
    });
  });

  it('invoice date range: two filters combined with a bare and, as the frontend does', () => {
    const where = byName('invoice date range').variables.query.where as { and: unknown[] };

    expect(where.and).toEqual([
      { invoiceDate: { gt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) } },
      { invoiceDate: { lt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) } },
    ]);
  });

  it('amount range: string bounds on totalAmount', () => {
    expect(byName('amount range').variables.query.where).toEqual({
      and: [{ totalAmount: { gt: '1000' } }, { totalAmount: { lt: '5000' } }],
    });
  });

  it('free-text search: an or of iLike over every searchable column, relations nested', () => {
    const where = byName('free-text search').variables.query.where as { or: unknown[] };

    expect(where.or).toHaveLength(24);
    expect(where.or[0]).toEqual({ invoiceNumber: { iLike: '%acme%' } });
    expect(where.or).toContainEqual({
      businessPartner: { tenant: { name: { iLike: '%acme%' } } },
    });
    expect(where.or).toContainEqual({ state: { name: { iLike: '%acme%' } } });
  });

  it('deep page: an offset on the last page of the table', () => {
    const { variables } = byName('deep page');

    expect(variables.query.offset).toBe(4990);
    expect(variables.query.limit).toBe(10);
  });

  it('deep page of a table smaller than a page starts at zero', () => {
    const small = buildListScenarios({
      stateName: 's',
      legalEntityName: 'l',
      total: 4,
      searchTerm: 'x',
    });

    expect(small.find((scenario) => scenario.name === 'deep page')?.variables.query.offset).toBe(0);
  });
});
