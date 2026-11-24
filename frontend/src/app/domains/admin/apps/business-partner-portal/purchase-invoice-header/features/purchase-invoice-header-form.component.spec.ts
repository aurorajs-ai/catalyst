/**
 * The invoice review form: the ONE Signal Form of the whole invoice (header, lines, line taxes,
 * breakdown and custom fields), its selectors, its debounced preview and its save payload.
 * Apollo is faked at the `Apollo` level: what is pinned is what is asked and what is sent.
 */
import '@angular/compiler';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { CustomFieldCatalogService, type CustomFieldCaptureGroup } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalPaymentMethod,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type FiscalPosition,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import scopeEn from '../../../../../../../../public/i18n/business-partner-portal/en.json';
import { TAX_LIST_CONFIG } from '../../../fiscal/tax';
import { BUSINESS_PARTNER_LIST_CONFIG } from '../../business-partner';
import { PARTNER_ADDRESS_LIST_CONFIG } from '../../partner-address';
import { previewPurchaseInvoiceHeaderQuery } from '../data-access/purchase-invoice-header.graphql';
import {
  type PurchaseInvoiceReviewPreview,
  type ReviewSavePayload,
} from '../data-access/purchase-invoice-review.derive';
import { PurchaseInvoiceBreakdown } from '../ui/purchase-invoice-breakdown.component';
import { PurchaseInvoiceLinesGrid } from '../ui/purchase-invoice-lines-grid.component';
import { PurchaseInvoiceHeaderFormComponent } from './purchase-invoice-header-form.component';

// jsdom has no scrollIntoView / ResizeObserver, which the combobox and the overlays use.
Element.prototype.scrollIntoView ??= () => undefined;
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
} as unknown as typeof IntersectionObserver;

const LEGAL_ENTITIES = [
  { id: 'le-1', name: 'Acme', legalName: 'Acme SL', countryId: 'country-es' },
  { id: 'le-2', name: 'Globex', legalName: 'Globex SA', countryId: 'country-pt' },
] as BusinessPartnerPortalLegalEntity[];
const FISCAL_POSITIONS = [
  { id: 'fp-1', name: 'Domestic purchase' },
  { id: 'fp-2', name: 'Intra-community purchase' },
] as FiscalPosition[];
const PAYMENT_METHODS = [
  { id: 'pm-1', name: 'Bank transfer' },
  { id: 'pm-2', name: 'Direct debit' },
] as BusinessPartnerPortalPaymentMethod[];
const SUPPLIERS = [
  { id: 'bp-2', externalId: 'S-200', tin: 'B222' },
  { id: 'bp-3', externalId: 'S-300', tin: 'B333' },
];
const TAXES = [
  {
    id: 'tax-irpf',
    name: 'IRPF 15%',
    percentage: 15,
    taxGroup: { rowId: 4, name: 'Withholdings' },
  },
  { id: 'tax-21', name: 'VAT', percentage: 21, taxGroup: { rowId: 1, name: 'VAT group' } },
  {
    id: 'tax-4',
    name: 'Super reduced VAT',
    percentage: 4,
    taxGroup: { rowId: 1, name: 'VAT group' },
  },
];
const PASS_THROUGH_TAX = {
  id: 'tax-pt',
  name: 'Pass-through expense',
  percentage: 0,
  category: 'PASS_THROUGH',
  taxGroup: { rowId: 5, name: 'Other' },
};

const LINE_GROUP: CustomFieldCaptureGroup = {
  groupId: 'g-l',
  rowId: 2,
  label: 'Costs',
  definitions: [
    { definitionId: 'def-line', rowId: 2, type: 'text', label: 'Cost center', required: false },
  ],
};

const HEADER_REQUIRED_GROUP: CustomFieldCaptureGroup = {
  groupId: 'g-h',
  rowId: 1,
  label: 'Review',
  definitions: [
    {
      definitionId: 'def-header',
      rowId: 1,
      type: 'text',
      label: 'Reviewer note',
      required: true,
    },
  ],
};

/** An invoice with no supplier assigned yet, whose columns differ from what the document read. */
const UNASSIGNED_EXTRACTED_DATA = {
  header: {
    supplierLegalName: 'READ NAME SL',
    supplierTin: 'A70000047',
    supplierAddressLine1: 'Calle Mayor 1',
    supplierAddressLine2: 'Piso 2',
    supplierPostalCode: '28001',
    supplierCity: 'Madrid',
    supplierProvince: 'Madrid',
    supplierCountryCode: 'ES',
    legalEntityTin: 'B-READ-1',
  },
};

function invoiceWithoutSupplier(): BusinessPartnerPortalPurchaseInvoiceHeader {
  return invoice({
    businessPartnerId: null,
    businessPartner: null,
    supplierLegalName: 'COLUMN NAME',
    supplierTin: 'COLUMN-TIN',
    supplierAddressLine1: 'Column street',
    legalEntityTin: 'COLUMN-LE-TIN',
    extractedData: UNASSIGNED_EXTRACTED_DATA,
  } as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>);
}

function invoice(
  overrides: Partial<BusinessPartnerPortalPurchaseInvoiceHeader> = {},
): BusinessPartnerPortalPurchaseInvoiceHeader {
  return {
    id: 'inv-1',
    invoiceNumber: 'PINV-2026-0001',
    legalEntityId: 'le-1',
    businessPartnerId: 'bp-1',
    businessPartner: {
      id: 'bp-1',
      externalId: 'S-100',
      tin: 'B111',
      tenant: { name: 'Ionos Tenant' },
    },
    supplierInvoiceNumber: 'SI-1',
    originalSupplierInvoiceNumber: 'ORIG-1',
    supplierLegalName: 'IONOS SE',
    supplierTin: 'B-COPY-111',
    supplierAddressLine1: 'Elgendorfer Str. 57',
    legalEntityLegalName: 'Acme Sociedad Limitada',
    legalEntityTin: 'B-ACME-1',
    invoiceDate: '2026-09-01T00:00:00.000Z',
    registrationDate: null,
    dueDate: '2026-10-01T00:00:00.000Z',
    paymentMethodId: 'pm-1',
    fiscalPositionId: 'fp-1',
    notes: 'first note',
    currencyCode: 'EUR',
    hasManualTaxAmounts: false,
    subtotal: 150,
    taxAmount: 26,
    totalAmount: 176,
    state: { category: { code: 'REVIEW' } },
    customFieldValues: [{ id: 'cv-h', definitionId: 'def-header', valueText: 'checked' }],
    traces: [],
    positions: [
      {
        id: 'pos-1',
        positionNumber: 1,
        description: 'First',
        quantity: 1,
        unitPrice: 100,
        productCode: 'P-1',
        subtotal: 100,
        discountPercent: 0,
        discountAmount: 0,
        positionTotal: 100,
        taxes: [{ id: 'ptx-1', taxId: 'tax-21', label: 'VAT', percentage: 21, amount: 21 }],
        customFieldValues: [],
      },
      {
        id: 'pos-2',
        positionNumber: 2,
        description: 'Second',
        quantity: 5,
        unitPrice: 10,
        productCode: 'P-2',
        subtotal: 50,
        discountPercent: 0,
        discountAmount: 0,
        positionTotal: 50,
        taxes: [],
        customFieldValues: [],
      },
    ],
    taxBreakdowns: [
      { id: 'brk-1', taxId: 'tax-21', label: 'VAT', percentage: 21, base: 100, amount: 21 },
    ],
    ...overrides,
  } as unknown as BusinessPartnerPortalPurchaseInvoiceHeader;
}

const previewOf = (
  overrides: Partial<PurchaseInvoiceReviewPreview> = {},
): PurchaseInvoiceReviewPreview =>
  ({
    positions: [],
    taxBreakdowns: [
      { key: 'tax-21', taxId: 'tax-21', label: 'VAT', percentage: 21, base: 100, amount: 21 },
    ],
    unassignedReadTaxBreakdowns: [],
    subtotal: 999,
    taxAmount: 21,
    totalAmount: 176,
    warnings: [],
    supplierTin: { verdict: 'NO_VERDICT', readTin: null, masterTin: null },
    legalEntityTin: { verdict: 'NO_VERDICT', readTin: null, masterTin: null },
    ...overrides,
  }) as PurchaseInvoiceReviewPreview;

interface SetupOptions {
  invoice?: BusinessPartnerPortalPurchaseInvoiceHeader;
  mode?: 'view' | 'edit';
  headerGroups?: CustomFieldCaptureGroup[];
  lineGroups?: CustomFieldCaptureGroup[];
  preview?: PurchaseInvoiceReviewPreview;
  suppliers?: unknown[];
  taxes?: unknown[];
  /** The billing addresses the partner master returns for the supplier (default: one in Italy). */
  billingAddresses?: unknown[];
}

function setup(options: SetupOptions = {}) {
  const apollo = {
    query: vi.fn((request: { query: unknown; variables: Record<string, unknown> }) => {
      if (request.query === previewPurchaseInvoiceHeaderQuery) {
        return of({
          data: {
            businessPartnerPortalPreviewPurchaseInvoiceHeader: options.preview ?? previewOf(),
          },
        });
      }
      if (request.query === BUSINESS_PARTNER_LIST_CONFIG.queryGet) {
        return of({ data: { objects: options.suppliers ?? SUPPLIERS } });
      }
      if (request.query === PARTNER_ADDRESS_LIST_CONFIG.queryGet) {
        return of({
          data: {
            objects: options.billingAddresses ?? [
              { rowId: 1, countryId: 'country-it', isPrimary: true },
            ],
          },
        });
      }
      if (request.query === TAX_LIST_CONFIG.queryGet) {
        return of({ data: { objects: options.taxes ?? TAXES } });
      }

      return of({ data: {} });
    }),
  };
  TestBed.configureTestingModule({
    imports: [
      PurchaseInvoiceHeaderFormComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: { 'business-partner-portal': scopeEn } },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
    providers: [
      provideRouter([]),
      { provide: Apollo, useValue: apollo },
      {
        provide: CustomFieldCatalogService,
        useValue: {
          fetch: (entityType: string) =>
            of({
              groups:
                entityType === 'BusinessPartnerPortalPurchaseInvoiceHeader'
                  ? (options.headerGroups ?? [])
                  : (options.lineGroups ?? []),
            }),
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(PurchaseInvoiceHeaderFormComponent);
  fixture.componentRef.setInput('initial', options.invoice ?? invoice());
  fixture.componentRef.setInput('mode', options.mode ?? 'edit');
  fixture.componentRef.setInput('legalEntityOptions', LEGAL_ENTITIES);
  fixture.componentRef.setInput('fiscalPositionOptions', FISCAL_POSITIONS);
  fixture.componentRef.setInput('paymentMethodOptions', PAYMENT_METHODS);
  const saved: ReviewSavePayload[] = [];
  fixture.componentInstance.save.subscribe((payload) => saved.push(payload));

  return { fixture, apollo, saved };
}

const settle = async (fixture: ComponentFixture<unknown>) => {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
};

/** With fake timers `whenStable` never resolves: flush the microtasks and render by hand. */
const tick = async (fixture: ComponentFixture<unknown>, ms = 0) => {
  fixture.detectChanges();
  await vi.advanceTimersByTimeAsync(ms);
  fixture.detectChanges();
};

const byTestId = (fixture: ComponentFixture<unknown>, testId: string) =>
  fixture.debugElement.query(By.css(`[data-testid="${testId}"]`));

const el = (fixture: ComponentFixture<unknown>, testId: string) =>
  fixture.nativeElement.querySelector(`[data-testid="${testId}"]`) as HTMLElement | null;

const typeInto = async (fixture: ComponentFixture<unknown>, testId: string, value: string) => {
  const input = el(fixture, testId) as HTMLInputElement | HTMLTextAreaElement;
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await settle(fixture);
};

const grid = (fixture: ComponentFixture<unknown>) =>
  fixture.debugElement.query(By.directive(PurchaseInvoiceLinesGrid))
    .componentInstance as PurchaseInvoiceLinesGrid;

const submit = async (fixture: ComponentFixture<PurchaseInvoiceHeaderFormComponent>) => {
  fixture.componentInstance.submit();
  await settle(fixture);
};

const supplierQueries = (apollo: ReturnType<typeof setup>['apollo']) =>
  apollo.query.mock.calls
    .map(([request]) => request)
    .filter((request) => request.query === BUSINESS_PARTNER_LIST_CONFIG.queryGet);

afterEach(() => {
  vi.useRealTimers();
});

describe('PurchaseInvoiceHeaderFormComponent', () => {
  describe('read-only mode', () => {
    it('explains the header, fiscal data, lines and breakdown cards with an info icon next to the title, not with a text under it', async () => {
      const { fixture } = setup({ mode: 'view', invoice: invoiceWithoutSupplier() });
      await settle(fixture);

      const text = fixture.nativeElement.textContent as string;
      expect(text).not.toContain('Current values of the invoice');
      expect(text).not.toContain('Values read from the document');
      expect(text).not.toContain('calculated from the lines');
      for (const [testId, label] of [
        [
          'header-help',
          'Current values of the invoice: read from the document, completed by the model or corrected by hand.',
        ],
        ['detected-data-help', 'Values read from the document.'],
        ['lines-help', 'Description, taxes and amount of each line, as printed on the document.'],
        [
          'breakdown-help',
          'The amounts and the total are calculated from the lines and the tax amounts.',
        ],
      ]) {
        const help = el(fixture, testId)!;
        expect(help.getAttribute('aria-label')).toBe(label);
        expect(help.querySelector('ng-icon[name="lucideInfo"]')).not.toBeNull();
        expect(help.parentElement?.querySelector('h3[hlmCardTitle]')).not.toBeNull();
      }
    });

    it('shows the header as text, with no field to type into', async () => {
      const { fixture } = setup({ mode: 'view' });
      await settle(fixture);

      const text = fixture.nativeElement.textContent as string;
      // The invoice number lives in the page header, not in the form.
      expect(text).not.toContain('PINV-2026-0001');
      expect(el(fixture, 'invoice-number')).toBeNull();
      expect(text).toContain('SI-1');
      expect(text).toContain('ORIG-1');
      expect(text).toContain('first note');
      expect(text).toContain('Acme SL');
      expect(text).toContain('Domestic purchase');
      expect(text).toContain('Bank transfer');
      expect(el(fixture, 'supplier-invoice-number-input')).toBeNull();
      expect(el(fixture, 'original-supplier-invoice-number-input')).toBeNull();
      expect(el(fixture, 'notes-input')).toBeNull();
      expect(el(fixture, 'supplier-select')).toBeNull();
    });

    it('shows the lines and the breakdown of the invoice read-only', async () => {
      const { fixture } = setup({ mode: 'view' });
      await settle(fixture);

      expect(fixture.nativeElement.querySelectorAll('[data-testid="line-row"]')).toHaveLength(2);
      expect(fixture.nativeElement.querySelectorAll('[data-testid="breakdown-row"]')).toHaveLength(
        1,
      );
      expect(el(fixture, 'add-line')).toBeNull();
      expect(el(fixture, 'total')?.textContent).toContain('176,00');
    });

    it('shows the data detected in the document, from extractedData and not from the columns, while no supplier is assigned', async () => {
      const { fixture } = setup({ mode: 'view', invoice: invoiceWithoutSupplier() });
      await settle(fixture);

      const block = el(fixture, 'detected-data')!;
      expect(block.textContent).toContain('READ NAME SL');
      expect(block.textContent).toContain('A70000047');
      expect(block.textContent).toContain('Calle Mayor 1');
      expect(block.textContent).toContain('28001');
      expect(block.textContent).toContain('ES');
      expect(block.textContent).toContain('B-READ-1');
      expect(block.textContent).not.toContain('COLUMN NAME');
      expect(block.textContent).not.toContain('COLUMN-TIN');
      expect(block.textContent).not.toContain('COLUMN-LE-TIN');
      expect(fixture.nativeElement.textContent).not.toContain('Fiscal data on the invoice');
    });

    it('does not show the detected data once a supplier is assigned', async () => {
      const { fixture } = setup({
        mode: 'view',
        invoice: invoice({
          extractedData: UNASSIGNED_EXTRACTED_DATA,
        } as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>),
      });
      await settle(fixture);

      expect(el(fixture, 'detected-data')).toBeNull();
    });

    it('places the detected data above the purchase invoice details', async () => {
      const { fixture } = setup({ mode: 'view', invoice: invoiceWithoutSupplier() });
      await settle(fixture);

      const block = el(fixture, 'detected-data')!;
      const details = el(fixture, 'header-help')!;
      expect(
        block.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('shows the header custom fields under the card title with no group title, indented like the lines', async () => {
      const { fixture } = setup({ mode: 'view', headerGroups: [HEADER_REQUIRED_GROUP] });
      await settle(fixture);

      const fields = el(fixture, 'header-custom-fields')!;
      expect(fields.textContent).toContain('Reviewer note');
      expect(fields.textContent).not.toContain('Review ');
      expect(fields.querySelector('h3')).toBeNull();
      expect(fields.classList).toContain('px-2');
    });

    it('shows the currency after the due date', async () => {
      const { fixture } = setup({ mode: 'view' });
      await settle(fixture);

      const titles = Array.from(
        fixture.nativeElement.querySelectorAll('[hlmFieldTitle]') as NodeListOf<HTMLElement>,
      ).map((title) => title.textContent?.trim());
      expect(titles.indexOf('Currency')).toBe(titles.indexOf('Due Date') + 1);
    });

    it('shows the custom fields of the header and of a line, but not editable', async () => {
      const { fixture } = setup({
        mode: 'view',
        headerGroups: [HEADER_REQUIRED_GROUP],
        lineGroups: [LINE_GROUP],
      });
      await settle(fixture);
      (
        fixture.nativeElement.querySelector(
          '[data-testid="line-custom-fields-toggle"]',
        ) as HTMLElement
      ).click();
      await settle(fixture);

      const header = fixture.nativeElement.querySelector('#def-header') as HTMLInputElement;
      const line = fixture.nativeElement.querySelector('#def-line') as HTMLInputElement;
      expect(header.value).toBe('checked');
      expect(header.disabled).toBe(true);
      expect(line.disabled).toBe(true);
    });

    it('asks the backend once for the live preview when it loads, and for no supplier options', async () => {
      vi.useFakeTimers();
      const { fixture, apollo } = setup({ mode: 'view' });
      await tick(fixture, 1000);

      expect(previewCalls(apollo)).toHaveLength(1);
      expect(supplierQueries(apollo)).toHaveLength(0);
    });

    it('names the breakdown taxes with the catalog even in read-only', async () => {
      vi.useFakeTimers();
      const { fixture } = setup({
        mode: 'view',
        invoice: invoice({
          taxBreakdowns: [
            { id: 'brk-1', taxId: 'tax-21', label: null, percentage: null, base: 100, amount: 21 },
          ],
        } as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>),
      });
      await tick(fixture, 1000);

      expect(el(fixture, 'breakdown-row')?.textContent).toContain('VAT');
    });

    it('asks again for the preview when the invoice is replaced, as after a save', async () => {
      vi.useFakeTimers();
      const { fixture, apollo } = setup({ mode: 'view' });
      await tick(fixture, 1000);

      fixture.componentRef.setInput('initial', invoice({ supplierInvoiceNumber: 'SI-SAVED' }));
      await tick(fixture, 1000);

      expect(previewCalls(apollo)).toHaveLength(2);
    });

    it('keeps the stored amounts in read-only and shows the live warnings of the preview, but no unassigned read rows', async () => {
      vi.useFakeTimers();
      const { fixture } = setup({
        mode: 'view',
        preview: previewOf({
          subtotal: 999,
          warnings: [
            {
              code: 'TOTAL_AMOUNT_MISMATCH',
              rowKind: null,
              rowId: null,
              detail: { expectedAmount: 176, readAmount: 180 },
            },
            {
              code: 'TAX_AMOUNT_MISMATCH',
              rowKind: 'TAX_BREAKDOWN',
              rowId: 'tax-21',
              detail: { expectedAmount: 21, readAmount: 22 },
            },
          ] as never,
          unassignedReadTaxBreakdowns: [
            { label: null, percentage: null, base: null, amount: 5 },
          ] as never,
        }),
      });
      await tick(fixture, 1000);

      expect(el(fixture, 'subtotal')?.textContent).toContain('150,00');
      expect(el(fixture, 'total-warning')?.textContent).toContain('180,00');
      expect(el(fixture, 'breakdown-warning')?.textContent).toContain('22,00');
      expect(el(fixture, 'unassigned-read-row')).toBeNull();
    });

    it('shows the live supplier verdict of the preview with both tax ids, not the trace history', async () => {
      const withOldTrace = invoice({
        traces: [
          {
            id: 't-1',
            eventType: 'SUPPLIER_TIN_MISMATCH',
            createdAt: '2026-09-02T10:00:00.000Z',
            detail: { readTin: 'OLD-READ', supplierTin: 'OLD-MASTER' },
          },
        ],
      } as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>);
      vi.useFakeTimers();
      const { fixture } = setup({
        mode: 'view',
        invoice: withOldTrace,
        preview: previewOf({
          supplierTin: {
            verdict: 'MISMATCH',
            readTin: 'READ-TIN',
            masterTin: 'MASTER-TIN',
          } as never,
        }),
      });
      await tick(fixture, 1000);

      const warning = el(fixture, 'supplier-tin')!;
      expect(warning.textContent).toContain('READ-TIN');
      expect(warning.textContent).toContain('MASTER-TIN');
      expect(warning.textContent).not.toContain('OLD-READ');
    });

    it('shows each reason the document is doubtful with its figures from the preview', async () => {
      vi.useFakeTimers();
      const { fixture } = setup({
        mode: 'view',
        preview: previewOf({
          warnings: [
            {
              code: 'DOUBT_REASON',
              rowKind: null,
              rowId: null,
              detail: { reason: 'KEY_FIELD_MISSING', field: 'invoiceDate' },
            },
            {
              code: 'DOUBT_REASON',
              rowKind: null,
              rowId: null,
              detail: { reason: 'TOTALS_MISMATCH', taxBase: 100, taxAmount: 21, total: 130 },
            },
            {
              code: 'DOUBT_REASON',
              rowKind: null,
              rowId: null,
              detail: {
                reason: 'OPERATION_INVALID',
                cause: 'OPERATION_FALSE',
                field: 'lines[1].positionTotal',
                operands: ['290', '29'],
                operator: 'subtract',
                result: 300,
                value: 261,
              },
            },
            {
              code: 'DOUBT_REASON',
              rowKind: null,
              rowId: null,
              detail: {
                reason: 'OPERATION_INVALID',
                cause: 'VALUE_NOT_RESULT',
                field: 'subtotal',
                operands: ['290', '29'],
                operator: 'subtract',
                result: 261,
                value: 262,
              },
            },
            {
              code: 'DOUBT_REASON',
              rowKind: null,
              rowId: null,
              detail: {
                reason: 'OPERATION_INVALID',
                cause: 'NO_OPERATION',
                field: 'totalAmount',
                operands: [],
                operator: null,
                result: null,
                value: 290,
              },
            },
          ] as never,
        }),
      });
      await tick(fixture, 1000);

      const reasons = fixture.nativeElement.querySelectorAll('[data-testid="doubt-reason"]');
      expect(reasons).toHaveLength(5);
      expect(reasons[0].textContent).toContain('invoiceDate');
      expect(reasons[1].textContent).toContain('100');
      expect(reasons[1].textContent).toContain('21');
      expect(reasons[1].textContent).toContain('130');
      // The three ways a numeric value is not applied read differently: a false operation, a value
      // that is not its result, and a value no operation backs.
      expect(reasons[2].textContent).toContain('lines[1].positionTotal');
      expect(reasons[2].textContent).toContain('does not hold');
      expect(reasons[2].textContent).toContain('290,00 − 29,00 = 300,00');
      expect(reasons[3].textContent).toContain('subtotal');
      expect(reasons[3].textContent).toContain('262,00');
      expect(reasons[3].textContent).toContain('not the result');
      expect(reasons[3].textContent).toContain('290,00 − 29,00 = 261,00');
      expect(reasons[4].textContent).toContain('totalAmount');
      expect(reasons[4].textContent).toContain('290,00');
      expect(reasons[4].textContent).toContain('no operation backs');
    });

    it.each([
      ['UNKNOWN_BREAKDOWN', 'does not exist'],
      ['HUMAN_CORRECTION', 'manual correction'],
      ['TOTALS_MISMATCH', 'without those rows'],
    ])(
      'reads a rejected removal of tax breakdown rows by its cause (%s), never as a raw key (BR-BPP-PURCHASE-INVOICE-HEADER-086)',
      async (cause, text) => {
        vi.useFakeTimers();
        const { fixture } = setup({
          mode: 'view',
          preview: previewOf({
            warnings: [
              {
                code: 'DOUBT_REASON',
                rowKind: null,
                rowId: null,
                detail: { reason: 'TAX_BREAKDOWN_REMOVAL_REJECTED', cause, detail: 'x' },
              },
            ] as never,
          }),
        });
        await tick(fixture, 1000);

        const reason = fixture.nativeElement.querySelector('[data-testid="doubt-reason"]');
        expect(reason.textContent).toContain(text);
        expect(reason.textContent).not.toContain('DoubtReason');
      },
    );

    it('names the reason that stayed unanswered, not the code of the entry', async () => {
      vi.useFakeTimers();
      const { fixture } = setup({
        mode: 'view',
        preview: previewOf({
          warnings: [
            {
              code: 'DOUBT_REASON',
              rowKind: null,
              rowId: null,
              detail: {
                reason: 'REASON_UNANSWERED',
                reasonIndex: 0,
                askedReason: 'TOTALS_MISMATCH',
                explanation: 'Kept in the stored doubt, never shown',
              },
            },
          ] as never,
        }),
      });
      await tick(fixture, 1000);

      const reasons = fixture.nativeElement.querySelectorAll('[data-testid="doubt-reason"]');
      expect(reasons).toHaveLength(1);
      expect(reasons[0].textContent).toContain('did not settle this reason');
      expect(reasons[0].textContent).toContain('totals do not add up');
      expect(reasons[0].textContent).not.toContain('Kept in the stored doubt');
    });

    it('shows one line per step 2 action: the field label, the previous value and the new one', async () => {
      vi.useFakeTimers();
      const { fixture } = setup({
        mode: 'view',
        preview: previewOf({
          warnings: [
            {
              code: 'DOUBT_ACTION',
              rowKind: null,
              rowId: null,
              detail: { field: 'totalAmount', kind: 'correct', from: '100', to: '110' },
            },
          ] as never,
        }),
      });
      await tick(fixture, 1000);

      const actions = fixture.nativeElement.querySelectorAll('[data-testid="doubt-action"]');
      expect(actions).toHaveLength(1);
      expect(actions[0].textContent.trim()).toBe('Total Amount: from 100 to 110');
      expect(el(fixture, 'doubt-action-operation')).toBeNull();
      expect(el(fixture, 'doubt-action-evidence')).toBeNull();
    });

    it('shows an em dash for a null new value', async () => {
      vi.useFakeTimers();
      const { fixture } = setup({
        mode: 'view',
        preview: previewOf({
          warnings: [
            {
              code: 'DOUBT_ACTION',
              rowKind: null,
              rowId: null,
              detail: { field: 'subtotal', kind: 'discard', from: '12', to: null },
            },
          ] as never,
        }),
      });
      await tick(fixture, 1000);

      expect(el(fixture, 'doubt-action')!.textContent.trim()).toBe('Subtotal: from 12 to —');
    });

    it('shows an em dash for a null previous value', async () => {
      vi.useFakeTimers();
      const { fixture } = setup({
        mode: 'view',
        preview: previewOf({
          warnings: [
            {
              code: 'DOUBT_ACTION',
              rowKind: null,
              rowId: null,
              detail: { field: 'subtotal', kind: 'discard', from: null, to: '12' },
            },
          ] as never,
        }),
      });
      await tick(fixture, 1000);

      expect(el(fixture, 'doubt-action')!.textContent.trim()).toBe('Subtotal: from — to 12');
    });

    it('shows the raw code of a field that has no label', async () => {
      vi.useFakeTimers();
      const { fixture } = setup({
        mode: 'view',
        preview: previewOf({
          warnings: [
            {
              code: 'DOUBT_ACTION',
              rowKind: null,
              rowId: null,
              detail: { field: 'taxBreakdowns[0].base', kind: 'correct', from: '100', to: '110' },
            },
          ] as never,
        }),
      });
      await tick(fixture, 1000);

      expect(el(fixture, 'doubt-action')!.textContent.trim()).toBe(
        'taxBreakdowns[0].base: from 100 to 110',
      );
    });

    it('shows a fixed line inside the card of a reason the second reading did not resolve', async () => {
      vi.useFakeTimers();
      const { fixture } = setup({
        mode: 'view',
        preview: previewOf({
          warnings: [
            {
              code: 'DOUBT_REASON',
              rowKind: null,
              rowId: null,
              detail: { reason: 'KEY_FIELD_MISSING', field: 'invoiceDate', unanswered: true },
            },
            {
              code: 'DOUBT_REASON',
              rowKind: null,
              rowId: null,
              detail: { reason: 'KEY_FIELD_MISSING', field: 'totalAmount' },
            },
          ] as never,
        }),
      });
      await tick(fixture, 1000);

      const reasons = fixture.nativeElement.querySelectorAll('[data-testid="doubt-reason"]');
      expect(reasons).toHaveLength(2);
      expect(reasons[0].textContent).toContain('invoiceDate');
      expect(reasons[0].textContent).toContain('The second reading did not resolve it');
      expect(reasons[1].textContent).not.toContain('The second reading did not resolve it');
    });

    it('writes a none operation of a rejected value with its operand and result', async () => {
      vi.useFakeTimers();
      const { fixture } = setup({
        mode: 'view',
        preview: previewOf({
          warnings: [
            {
              code: 'DOUBT_REASON',
              rowKind: null,
              rowId: null,
              detail: {
                reason: 'OPERATION_INVALID',
                cause: 'OPERATION_FALSE',
                field: 'totalAmount',
                operands: ['289'],
                operator: 'none',
                result: 290,
                value: 290,
              },
            },
          ] as never,
        }),
      });
      await tick(fixture, 1000);

      expect(el(fixture, 'doubt-reason')!.textContent).toContain('289,00 = 290,00');
    });

    it('shows no doubt warning when the preview carries none', async () => {
      vi.useFakeTimers();
      const { fixture } = setup({ mode: 'view' });
      await tick(fixture, 1000);

      expect(el(fixture, 'doubt-reason')).toBeNull();
      expect(el(fixture, 'doubt-action')).toBeNull();
    });

    it('shows no verdict from the trace while the preview says there is none', async () => {
      const withOldTrace = invoice({
        traces: [
          {
            id: 't-1',
            eventType: 'SUPPLIER_TIN_MISMATCH',
            createdAt: '2026-09-02T10:00:00.000Z',
            detail: { readTin: 'OLD-READ', supplierTin: 'OLD-MASTER' },
          },
        ],
      } as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>);
      vi.useFakeTimers();
      const { fixture } = setup({ mode: 'view', invoice: withOldTrace });
      await tick(fixture, 1000);

      expect(el(fixture, 'supplier-tin')).toBeNull();
    });
  });

  describe('edit mode: header', () => {
    it('edits the supplier invoice number, the notes and the dates, and sends them on save', async () => {
      const { fixture, saved } = setup();
      await settle(fixture);

      await typeInto(fixture, 'supplier-invoice-number-input', 'SI-CORRECTED');
      await typeInto(fixture, 'original-supplier-invoice-number-input', 'ORIG-CORRECTED');
      await typeInto(fixture, 'notes-input', 'corrected by hand');
      await submit(fixture);

      expect(saved).toHaveLength(1);
      expect(saved[0]).toMatchObject({
        id: 'inv-1',
        supplierInvoiceNumber: 'SI-CORRECTED',
        originalSupplierInvoiceNumber: 'ORIG-CORRECTED',
        notes: 'corrected by hand',
        invoiceDate: '2026-09-01T00:00:00.000Z',
        paymentMethodId: 'pm-1',
        fiscalPositionId: 'fp-1',
      });
    });

    it('labels the legal entities with their legal name', async () => {
      const { fixture } = setup();
      await settle(fixture);

      const options = byTestId(fixture, 'legal-entity-select').componentInstance.options();
      expect(options.map((option: { label: string }) => option.label)).toEqual([
        'Acme SL',
        'Globex SA',
      ]);
    });

    it('makes the custom fields of the header editable', async () => {
      const { fixture } = setup({ headerGroups: [HEADER_REQUIRED_GROUP] });
      await settle(fixture);

      expect(
        (fixture.nativeElement.querySelector('#def-header') as HTMLInputElement).disabled,
      ).toBe(false);
    });

    it('never offers the supplier and legal-entity fiscal data for editing and never sends them', async () => {
      const { fixture, saved } = setup({ invoice: invoiceWithoutSupplier() });
      await settle(fixture);

      const typed = (
        Array.from(fixture.nativeElement.querySelectorAll('input')) as HTMLInputElement[]
      )
        .map((input) => input.value)
        .join('|');
      expect(typed).not.toContain('READ NAME SL');
      expect(typed).not.toContain('A70000047');
      expect(el(fixture, 'detected-data')).not.toBeNull();
      expect(el(fixture, 'detected-data')?.querySelector('input')).toBeNull();

      await submit(fixture);
      expect(Object.keys(saved[0])).not.toContain('supplierTin');
      expect(Object.keys(saved[0])).not.toContain('supplierLegalName');
      expect(Object.keys(saved[0])).not.toContain('legalEntityTin');
    });

    it('offers the payment methods and the fiscal positions it was given, the latter labelled as the operation type', async () => {
      const { fixture } = setup();
      await settle(fixture);

      const methods = byTestId(fixture, 'payment-method-select').componentInstance.options();
      expect(methods.map((option: { label: string }) => option.label)).toEqual([
        'Bank transfer',
        'Direct debit',
      ]);
      const positions = byTestId(fixture, 'fiscal-position-select').componentInstance.options();
      expect(positions.map((option: { label: string }) => option.label)).toEqual([
        'Domestic purchase',
        'Intra-community purchase',
      ]);
      expect(el(fixture, 'fiscal-position-field')?.textContent).toContain('Operation type');
    });

    it('keeps the detected data visible in edit mode while the reviewer picks a supplier, since none is stored yet', async () => {
      const { fixture } = setup({ mode: 'edit', invoice: invoiceWithoutSupplier() });
      await settle(fixture);
      expect(el(fixture, 'detected-data')).not.toBeNull();

      byTestId(fixture, 'supplier-select').triggerEventHandler('selected', 'bp-1');
      await settle(fixture);

      expect(el(fixture, 'detected-data')).not.toBeNull();
    });

    it('hides the detected data in edit mode when the stored invoice has a supplier', async () => {
      const { fixture } = setup({
        mode: 'edit',
        invoice: invoice({
          extractedData: UNASSIGNED_EXTRACTED_DATA,
        } as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>),
      });
      await settle(fixture);

      expect(el(fixture, 'detected-data')).toBeNull();
    });
  });

  describe('edit mode: legal entity and supplier selectors', () => {
    it('sends no selection flag when neither selector was used', async () => {
      const { fixture, saved } = setup();
      await settle(fixture);

      await submit(fixture);

      expect(saved[0]).toMatchObject({ isSupplierSelected: false, isLegalEntitySelected: false });
    });

    it('flags the legal entity as selected when the reviewer picks the one it already has', async () => {
      const { fixture, saved } = setup();
      await settle(fixture);

      byTestId(fixture, 'legal-entity-select').triggerEventHandler('selected', 'le-1');
      await submit(fixture);

      expect(saved[0]).toMatchObject({
        legalEntityId: 'le-1',
        isLegalEntitySelected: true,
        isSupplierSelected: false,
      });
    });

    it('assigns a legal entity to an invoice that had none and flags it', async () => {
      const { fixture, saved } = setup({ invoice: invoice({ legalEntityId: null }) });
      await settle(fixture);

      byTestId(fixture, 'legal-entity-select').triggerEventHandler('selected', 'le-2');
      await submit(fixture);

      expect(saved[0]).toMatchObject({ legalEntityId: 'le-2', isLegalEntitySelected: true });
    });

    it('flags the supplier as selected when the reviewer picks the one it already has', async () => {
      const { fixture, saved } = setup();
      await settle(fixture);

      byTestId(fixture, 'supplier-select').triggerEventHandler('selected', 'bp-1');
      await submit(fixture);

      expect(saved[0]).toMatchObject({
        businessPartnerId: 'bp-1',
        isSupplierSelected: true,
        isLegalEntitySelected: false,
      });
    });

    it('asks only for the suppliers assigned to the legal entity of the invoice', async () => {
      const { fixture, apollo } = setup();
      await settle(fixture);

      const queries = supplierQueries(apollo);
      expect(queries).toHaveLength(1);
      expect(queries[0].variables['query']).toMatchObject({
        where: { legalEntities: { id: { eq: 'le-1' } } },
      });
    });

    it('asks again for the suppliers of the new legal entity when it changes', async () => {
      const { fixture, apollo } = setup();
      await settle(fixture);

      byTestId(fixture, 'legal-entity-select').componentInstance.value.set('le-2');
      await settle(fixture);

      const queries = supplierQueries(apollo);
      expect(queries.at(-1)?.variables['query']).toMatchObject({
        where: { legalEntities: { id: { eq: 'le-2' } } },
      });
    });

    describe('tax catalog', () => {
      const taxQueries = (apollo: ReturnType<typeof setup>['apollo']) =>
        apollo.query.mock.calls
          .map(([request]) => request)
          .filter((request) => request.query === TAX_LIST_CONFIG.queryGet);

      it('is the catalog of the country of the supplier billing address, not of the legal entity', async () => {
        const { fixture, apollo } = setup();
        await settle(fixture);

        const queries = taxQueries(apollo);
        expect(queries).toHaveLength(1);
        expect(queries[0].variables['query']).toMatchObject({
          where: { countryId: { eq: 'country-it' } },
        });
      });

      it('is empty, and not even requested, when the supplier has no billing address', async () => {
        const { fixture, apollo } = setup({ billingAddresses: [] });
        await settle(fixture);

        expect(taxQueries(apollo)).toHaveLength(0);
      });

      it('is empty when no supplier is selected', async () => {
        const { fixture, apollo } = setup({ invoice: invoice({ businessPartnerId: null }) });
        await settle(fixture);

        expect(taxQueries(apollo)).toHaveLength(0);
      });
    });

    it('searches the suppliers by what the reviewer types', async () => {
      const { fixture, apollo } = setup();
      await settle(fixture);

      byTestId(fixture, 'supplier-select').triggerEventHandler('searchChange', 'B22');
      await settle(fixture);

      const last = supplierQueries(apollo).at(-1)!;
      expect(JSON.stringify(last.variables['query'])).toContain('%B22%');
    });

    it('still shows the current supplier when it is not among the suppliers of the legal entity', async () => {
      const { fixture } = setup();
      await settle(fixture);

      const select = byTestId(fixture, 'supplier-select').componentInstance;
      const options = select.options() as { value: string; label: string }[];
      // Fetched: bp-2 and bp-3. The current one, bp-1, is outside that filter.
      expect(options.map(({ value }) => value)).toEqual(['bp-1', 'bp-2', 'bp-3']);
      expect(options[0].label).toBe('Ionos Tenant · B111');
      expect(select.value()).toBe('bp-1');
    });

    it('keeps showing the supplier just picked after a later search no longer lists it', async () => {
      const { fixture, apollo } = setup();
      await settle(fixture);
      byTestId(fixture, 'supplier-select').componentInstance.value.set('bp-3');
      byTestId(fixture, 'supplier-select').triggerEventHandler('selected', 'bp-3');
      await settle(fixture);

      apollo.query.mockClear();
      byTestId(fixture, 'supplier-select').triggerEventHandler('searchChange', 'zzz');
      await settle(fixture);

      const options = byTestId(fixture, 'supplier-select').componentInstance.options() as {
        value: string;
      }[];
      expect(options[0].value).toBe('bp-3');
    });
  });

  describe('edit mode: lines, taxes and validation', () => {
    it('sends the lines in the order of the grid after a move, an addition and a deletion', async () => {
      const { fixture, saved } = setup();
      await settle(fixture);

      grid(fixture).lineAdd.emit();
      grid(fixture).lineMove.emit({ previousIndex: 2, currentIndex: 0 });
      grid(fixture).lineRemove.emit('pos-2');
      await settle(fixture);
      const added = (el(fixture, 'line-description') as HTMLInputElement | null)!;
      expect(added.value).toBe('');
      await typeInto(fixture, 'line-description', 'Transport');
      await submit(fixture);

      const lines = saved[0].positions;
      expect(lines.map(({ description }) => description)).toEqual(['Transport', 'First']);
      expect(lines[1].id).toBe('pos-1');
      expect(lines[0].id).toEqual(expect.any(String));
    });

    it('blocks the save, with no payload, while a line has no description', async () => {
      const { fixture, saved } = setup();
      await settle(fixture);

      await typeInto(fixture, 'line-description', '');
      await submit(fixture);

      expect(saved).toHaveLength(0);
    });

    it('keeps the stored row of a tax that stays and adds a client row for a new one', async () => {
      const { fixture, saved } = setup();
      await settle(fixture);

      grid(fixture).taxesChange.emit({ positionId: 'pos-1', taxIds: ['tax-21', 'tax-4'] });
      await settle(fixture);
      await submit(fixture);

      const taxes = saved[0].positions[0].taxes;
      expect(taxes).toHaveLength(2);
      expect(taxes[0]).toEqual({ id: 'ptx-1', taxId: 'tax-21' });
      expect(taxes[1]).toEqual({ id: expect.any(String), taxId: 'tax-4' });
    });

    it('offers the purchase taxes of the country of the supplier billing address', async () => {
      const { fixture, apollo } = setup();
      await settle(fixture);

      const request = apollo.query.mock.calls
        .map(([call]) => call)
        .find((call) => call.query === TAX_LIST_CONFIG.queryGet)!;
      expect(request.variables['query']).toMatchObject({
        where: {
          countryId: { eq: 'country-it' },
          scope: { eq: 'PURCHASES' },
          isActive: { eq: true },
        },
      });
      expect(grid(fixture).taxOptions()).toEqual([
        { value: 'tax-4', label: 'Super reduced VAT', group: 'VAT group' },
        { value: 'tax-21', label: 'VAT', group: 'VAT group' },
        { value: 'tax-irpf', label: 'IRPF 15%', group: 'Withholdings' },
      ]);
    });

    it('blocks the save while a required header custom field is empty, and sends it once filled', async () => {
      const withEmptyValue = invoice({ customFieldValues: [] });
      const { fixture, saved } = setup({
        invoice: withEmptyValue,
        headerGroups: [HEADER_REQUIRED_GROUP],
      });
      await settle(fixture);

      await submit(fixture);
      expect(saved).toHaveLength(0);

      const note = fixture.nativeElement.querySelector('#def-header') as HTMLInputElement;
      note.value = 'looked at it';
      note.dispatchEvent(new Event('input', { bubbles: true }));
      await settle(fixture);
      await submit(fixture);

      expect(saved).toHaveLength(1);
      expect(saved[0].customFieldValues).toEqual([
        { definitionId: 'def-header', value: 'looked at it' },
      ]);
    });
  });

  describe('edit mode: live preview', () => {
    it('asks for one preview 300 ms after the last change, with the latest payload', async () => {
      vi.useFakeTimers();
      const { fixture, apollo } = setup();
      await tick(fixture, 1000);
      apollo.query.mockClear();

      await typeInto(fixture, 'line-quantity', '110');
      await tick(fixture, 100);
      await typeInto(fixture, 'line-quantity', '120');
      await tick(fixture, 299);
      expect(previewCalls(apollo)).toHaveLength(0);

      await tick(fixture, 1);

      const calls = previewCalls(apollo);
      expect(calls).toHaveLength(1);
      expect(calls[0].variables['payload']).toMatchObject({
        id: 'inv-1',
        positions: [
          { id: 'pos-1', quantity: 120, unitPrice: 100, discountPercent: 0 },
          { id: 'pos-2', quantity: 5, unitPrice: 10, discountPercent: 0 },
        ],
      });
    });

    it('shows what the preview derived for the line (amount and the discount figure not typed) without asking again', async () => {
      vi.useFakeTimers();
      const { fixture, apollo } = setup({
        invoice: invoice({
          positions: [
            {
              id: 'pos-1',
              positionNumber: 1,
              description: 'First',
              quantity: 1,
              unitPrice: 100,
              productCode: null,
              subtotal: 100,
              discountPercent: 10,
              discountAmount: 10,
              positionTotal: 90,
              taxes: [],
              customFieldValues: [],
            },
          ] as never,
        }),
        preview: previewOf({
          positions: [
            {
              id: 'pos-1',
              quantity: 1,
              unitPrice: 100,
              subtotal: 100,
              discountPercent: 20,
              discountAmount: 20,
              positionTotal: 80,
              taxes: [],
            },
          ] as never,
        }),
      });
      await tick(fixture, 1000);
      await typeInto(fixture, 'line-discount-percent', '20');
      await tick(fixture, 1000);

      expect((el(fixture, 'line-discount-amount') as HTMLInputElement).value).toBe('20');
      expect(el(fixture, 'line-amount')?.textContent).toContain('80,00');
      // Initial preview + the one for the typed percent; writing the derived figures back is not a change.
      expect(previewCalls(apollo)).toHaveLength(2);
    });

    it('sends the quantity, the unit price and the one discount figure typed last, never the amount', async () => {
      vi.useFakeTimers();
      const { fixture, saved } = setup({
        invoice: invoice({
          positions: [
            {
              id: 'pos-1',
              positionNumber: 1,
              description: 'First',
              quantity: 2,
              unitPrice: 100,
              productCode: null,
              subtotal: 200,
              discountPercent: 10,
              discountAmount: 20,
              positionTotal: 180,
              taxes: [],
              customFieldValues: [],
            },
          ] as never,
        }),
      });
      await tick(fixture, 1000);
      await typeInto(fixture, 'line-discount-amount', '15');
      await tick(fixture, 1000);

      fixture.componentInstance.submit();
      await tick(fixture);

      expect(saved[0].positions[0]).toEqual(
        expect.objectContaining({
          id: 'pos-1',
          quantity: 2,
          unitPrice: 100,
          discountAmount: 15,
        }),
      );
      expect(Object.keys(saved[0].positions[0])).not.toContain('discountPercent');
      expect(Object.keys(saved[0].positions[0])).not.toContain('positionTotal');
    });

    it('does not save while the unit price of a line is empty', async () => {
      vi.useFakeTimers();
      const { fixture, saved } = setup();
      await tick(fixture, 1000);

      await typeInto(fixture, 'line-unit-price', '');
      fixture.componentInstance.submit();
      await tick(fixture);

      expect(saved).toHaveLength(0);
    });

    it('shows the amounts the preview derived and sends none of its own', async () => {
      vi.useFakeTimers();
      const { fixture, saved } = setup({ preview: previewOf({ subtotal: 999 }) });
      await tick(fixture, 1000);

      expect(el(fixture, 'subtotal')?.textContent).toContain('999,00');

      fixture.componentInstance.submit();
      await tick(fixture);
      expect(JSON.stringify(saved[0])).not.toContain('999');
    });

    it('asks for a preview as soon as the form goes from read-only to edit', async () => {
      vi.useFakeTimers();
      const { fixture, apollo } = setup({ mode: 'view' });
      await tick(fixture, 1000);
      expect(previewCalls(apollo)).toHaveLength(1);

      fixture.componentRef.setInput('mode', 'edit');
      await tick(fixture, 300);

      expect(previewCalls(apollo)).toHaveLength(2);
    });

    it('does not ask again for the same payload, and asks anew whenever the mode changes', async () => {
      vi.useFakeTimers();
      const { fixture, apollo } = setup();
      await tick(fixture, 1000);
      expect(previewCalls(apollo)).toHaveLength(1);

      fixture.componentRef.setInput('mode', 'view');
      await tick(fixture, 1000);
      fixture.componentRef.setInput('mode', 'edit');
      await tick(fixture, 1000);

      expect(previewCalls(apollo)).toHaveLength(3);
    });

    it('opens the breakdown row of a tax the lines now carry, with no typed amount in automatic mode', async () => {
      vi.useFakeTimers();
      const { fixture, saved } = setup({
        preview: previewOf({
          taxBreakdowns: [
            { key: 'tax-21', taxId: 'tax-21', label: 'VAT', percentage: 21, base: 100, amount: 21 },
            { key: 'tax-4', taxId: 'tax-4', label: 'VAT 4', percentage: 4, base: 50, amount: 2 },
          ] as never,
        }),
      });
      await tick(fixture, 1000);

      const breakdown = fixture.debugElement.query(By.directive(PurchaseInvoiceBreakdown));
      const rows = breakdown.nativeElement.querySelectorAll('[data-testid="breakdown-row"]');
      expect(rows).toHaveLength(2);
      fixture.componentInstance.submit();
      await tick(fixture);
      expect(saved[0].taxBreakdownAmounts).toEqual([]);
    });

    it('starts a new row of a manual breakdown from the amount shown, and keeps what the reviewer typed', async () => {
      vi.useFakeTimers();
      const { fixture, saved } = setup({
        invoice: invoice({ hasManualTaxAmounts: true }),
        preview: previewOf({
          taxBreakdowns: [
            { key: 'tax-21', taxId: 'tax-21', label: 'VAT', percentage: 21, base: 100, amount: 22 },
            { key: 'tax-4', taxId: 'tax-4', label: 'VAT 4', percentage: 4, base: 50, amount: 2 },
          ] as never,
        }),
      });
      await tick(fixture, 1000);

      fixture.componentInstance.submit();
      await tick(fixture);

      expect(saved[0].taxBreakdownAmounts).toEqual([
        { key: 'tax-21', amount: 21 },
        { key: 'tax-4', amount: 2 },
      ]);
    });
  });

  describe('manual breakdown of a pass-through row', () => {
    it('renders no amount input for it and never sends an amount for it', async () => {
      vi.useFakeTimers();
      const { fixture, saved } = setup({
        invoice: invoice({ hasManualTaxAmounts: true }),
        taxes: [...TAXES, PASS_THROUGH_TAX],
        preview: previewOf({
          taxBreakdowns: [
            { key: 'tax-21', taxId: 'tax-21', label: 'VAT', percentage: 21, base: 100, amount: 21 },
            { key: 'tax-pt', taxId: 'tax-pt', label: null, percentage: null, base: 50, amount: 50 },
          ] as never,
        }),
      });
      await tick(fixture, 1000);
      await tick(fixture, 1000);

      const rows = Array.from(
        fixture.nativeElement.querySelectorAll('[data-testid="breakdown-row"]'),
      ) as HTMLElement[];
      expect(rows).toHaveLength(2);
      expect(rows[0].querySelector('input')).not.toBeNull();
      expect(rows[1].querySelector('input')).toBeNull();
      expect(rows[1].textContent).toContain('50,00');

      fixture.componentInstance.submit();
      await tick(fixture);

      expect(saved[0].taxBreakdownAmounts).toEqual([{ key: 'tax-21', amount: 21 }]);
    });
  });

  describe('cancel', () => {
    it('restores every loaded value, in the header, the lines and the selector flags', async () => {
      const { fixture, saved } = setup();
      await settle(fixture);
      await typeInto(fixture, 'supplier-invoice-number-input', 'CHANGED');
      await typeInto(fixture, 'line-description', 'CHANGED LINE');
      grid(fixture).lineAdd.emit();
      byTestId(fixture, 'supplier-select').triggerEventHandler('selected', 'bp-1');
      await settle(fixture);

      fixture.componentInstance.reset();
      await settle(fixture);
      await submit(fixture);

      expect(saved[0]).toMatchObject({
        supplierInvoiceNumber: 'SI-1',
        isSupplierSelected: false,
      });
      expect(saved[0].positions.map(({ description }) => description)).toEqual(['First', 'Second']);
    });

    it('shows the stored supplier again, in the options and in the read-only label, after picking another one', async () => {
      const { fixture } = setup();
      await settle(fixture);
      byTestId(fixture, 'supplier-select').triggerEventHandler('selected', 'bp-3');
      await settle(fixture);
      const options = () =>
        byTestId(fixture, 'supplier-select').componentInstance.options() as {
          value: string;
          label: string;
        }[];
      expect(options()[0].value).toBe('bp-3');

      fixture.componentInstance.reset();
      await settle(fixture);

      expect(options()[0]).toEqual({ value: 'bp-1', label: 'Ionos Tenant · B111' });
      fixture.componentRef.setInput('mode', 'view');
      await settle(fixture);
      expect(fixture.nativeElement.textContent).toContain('Ionos Tenant · B111');
      expect(fixture.nativeElement.textContent).not.toContain('B333');
    });
  });
});

function previewCalls(apollo: ReturnType<typeof setup>['apollo']) {
  return apollo.query.mock.calls
    .map(([request]) => request)
    .filter((request) => request.query === previewPurchaseInvoiceHeaderQuery);
}
