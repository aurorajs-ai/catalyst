import { type TranslocoService } from '@jsverse/transloco';
import { type BusinessPartnerPortalPurchaseInvoiceHeader } from '@src/src/app/aurora.types';
import { getPurchaseInvoiceHeaderStandaloneColumns } from './purchase-invoice-header.columns';

const translatorIn = (lang: string) => ({
  getActiveLang: () => lang,
  translate: (key: string) => key,
});

const columnsIn = (lang: string) =>
  getPurchaseInvoiceHeaderStandaloneColumns({
    translator: translatorIn(lang) as unknown as TranslocoService,
  });

const invoice = {
  state: {
    nameI18n: { en: 'In review', es: 'En revisión' },
    translatedLocales: ['en', 'es'],
    color: '#f59e0b',
    sort: 20,
  },
} as unknown as BusinessPartnerPortalPurchaseInvoiceHeader;

describe('purchase invoice state column', () => {
  const stateColumn = (lang = 'en') =>
    columnsIn(lang).find(
      (column) =>
        'relation' in column &&
        column.relation?.association === 'state' &&
        !column.id?.includes('category'),
    )!;

  it('sorts by the order of the state, not by its translated name', () => {
    const column = stateColumn();

    expect(column.id).toBe('state.sort');
    expect(column.sortable).toBe(true);
  });

  it('is neither searched nor filtered: the server cannot compare a per-locale map as text', () => {
    const column = stateColumn();

    expect(column.searchable).toBe(false);
    expect(column.filterable).toBe(false);
  });

  it('exposes the name in the active language to the export and to the cell value', () => {
    const accessor = (column: ReturnType<typeof stateColumn>) =>
      (column as unknown as { accessorFn: (row: unknown) => string }).accessorFn(invoice);

    expect(accessor(stateColumn('en'))).toBe('In review');
    expect(accessor(stateColumn('es'))).toBe('En revisión');
  });

  it('hands the badge the per-locale name and the state color', () => {
    const cell = (stateColumn().cell as (info: unknown) => { inputs?: Record<string, unknown> })({
      row: { original: invoice },
    });

    expect(cell.inputs).toMatchObject({
      nameI18n: { en: 'In review', es: 'En revisión' },
      translatedLocales: ['en', 'es'],
      color: '#f59e0b',
    });
  });
});

describe('purchase invoice ERP status column', () => {
  const erpInvoice = {
    erpStatus: {
      nameI18n: { en: 'Posted', es: 'Contabilizada' },
      translatedLocales: ['en', 'es'],
      color: '#2563eb',
      sort: 2,
    },
  } as unknown as BusinessPartnerPortalPurchaseInvoiceHeader;

  const erpColumn = (lang = 'en') =>
    columnsIn(lang).find(
      (column) => 'relation' in column && column.relation?.association === 'erpStatus',
    )!;

  it('is a relation to the ERP status that sorts by its order and is neither searched nor filtered', () => {
    const column = erpColumn();

    expect(column.id).toBe('erpStatus.sort');
    expect(column.sortable).toBe(true);
    expect(column.searchable).toBe(false);
    expect(column.filterable).toBe(false);
  });

  it('exposes the name in the active language to the export, and an empty value before SAP reports', () => {
    const accessor = (lang: string, row: unknown) =>
      (erpColumn(lang) as unknown as { accessorFn: (row: unknown) => string }).accessorFn(row);

    expect(accessor('en', erpInvoice)).toBe('Posted');
    expect(accessor('es', erpInvoice)).toBe('Contabilizada');
    expect(accessor('en', { erpStatus: null })).toBeFalsy();
  });

  it('hands the badge the per-locale name and the ERP status color', () => {
    const cell = (erpColumn().cell as (info: unknown) => { inputs?: Record<string, unknown> })({
      row: { original: erpInvoice },
    });

    expect(cell.inputs).toMatchObject({
      nameI18n: { en: 'Posted', es: 'Contabilizada' },
      translatedLocales: ['en', 'es'],
      color: '#2563eb',
    });
  });
});
