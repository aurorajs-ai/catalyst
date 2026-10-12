import '@angular/compiler';
import { signal, type WritableSignal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { TranslocoTestingModule } from '@jsverse/transloco';
import scopeEn from '../../../../../../../../public/i18n/business-partner-portal/en.json';
import {
  groupReviewWarnings,
  type PurchaseInvoiceReviewView,
  type ReviewBreakdownModel,
} from '../data-access/purchase-invoice-review.derive';
import { PurchaseInvoiceBreakdown } from './purchase-invoice-breakdown.component';

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

interface FormModel {
  hasManualTaxAmounts: boolean;
  taxBreakdowns: ReviewBreakdownModel[];
}

const rowModel = (key: string, amount: number | null): ReviewBreakdownModel => ({
  key,
  taxId: key,
  label: 'VAT',
  percentage: 21,
  base: 150,
  amount,
});

const viewOf = (overrides: Partial<PurchaseInvoiceReviewView> = {}): PurchaseInvoiceReviewView => ({
  positions: [],
  taxBreakdowns: [
    { key: 'tax-21', taxId: 'tax-21', label: 'VAT', percentage: 21, base: 150, amount: 31.5 },
    { key: 'tax-10', taxId: 'tax-10', label: 'Reduced VAT', percentage: 10, base: 50, amount: 5 },
  ],
  subtotal: 200,
  taxAmount: 36.5,
  expectedTotalAmount: 236.5,
  totalAmount: 236.5,
  warnings: groupReviewWarnings([]),
  supplierTin: null,
  legalEntityTin: null,
  ...overrides,
});

function setup(
  options: {
    mode?: 'view' | 'edit';
    manual?: boolean;
    view?: PurchaseInvoiceReviewView;
    taxNames?: Record<string, string>;
  } = {},
) {
  TestBed.configureTestingModule({
    imports: [
      PurchaseInvoiceBreakdown,
      TranslocoTestingModule.forRoot({
        langs: { en: { 'business-partner-portal': scopeEn } },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
  });
  const model: WritableSignal<FormModel> = signal({
    hasManualTaxAmounts: options.manual ?? false,
    taxBreakdowns: [rowModel('tax-21', 31.5), rowModel('tax-10', 5)],
  });
  const fields = TestBed.runInInjectionContext(() => form(model));
  const fixture = TestBed.createComponent(PurchaseInvoiceBreakdown);
  fixture.componentRef.setInput('mode', options.mode ?? 'edit');
  fixture.componentRef.setInput('view', options.view ?? viewOf());
  fixture.componentRef.setInput('breakdowns', fields.taxBreakdowns);
  fixture.componentRef.setInput('hasManualTaxAmounts', fields.hasManualTaxAmounts);
  fixture.componentRef.setInput('taxNames', options.taxNames ?? {});

  return { fixture, model };
}

const settle = async (fixture: ComponentFixture<unknown>) => {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
};

const all = (fixture: ComponentFixture<unknown>, testId: string) =>
  Array.from(fixture.nativeElement.querySelectorAll(`[data-testid="${testId}"]`)) as HTMLElement[];

const one = (fixture: ComponentFixture<unknown>, testId: string) =>
  fixture.nativeElement.querySelector(`[data-testid="${testId}"]`) as HTMLElement | null;

describe('PurchaseInvoiceBreakdown', () => {
  it('shows the subtotal, one row per tax with its base and amount, and the read total', async () => {
    const { fixture } = setup({ mode: 'view' });
    await settle(fixture);

    expect(one(fixture, 'subtotal')?.textContent).toContain('200,00');
    const rows = all(fixture, 'breakdown-row');
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain('VAT');
    expect(rows[0].textContent).toContain('21%');
    expect(rows[0].textContent).toContain('150,00');
    expect(rows[0].textContent).toContain('31,50');
    expect(rows[1].textContent).toContain('Reduced VAT');
    expect(one(fixture, 'total')?.textContent).toContain('236,50');
  });

  it('has no inputs and no switch in read-only mode, and says which mode the amounts are in', async () => {
    const { fixture } = setup({ mode: 'view', manual: true });
    await settle(fixture);

    expect(fixture.nativeElement.querySelectorAll('input')).toHaveLength(0);
    expect(fixture.nativeElement.querySelector('[role="switch"]')).toBeNull();
    expect(one(fixture, 'amount-mode')?.textContent).toContain('Manual');
  });

  describe('automatic and manual amounts', () => {
    it('switches the whole breakdown to manual with the switch, which is bound to the form', async () => {
      const { fixture, model } = setup({ manual: false });
      await settle(fixture);
      expect(one(fixture, 'amount-mode')?.textContent).toContain('Automatic');

      fixture.nativeElement.querySelector('[role="switch"]').click();
      await settle(fixture);

      expect(model().hasManualTaxAmounts).toBe(true);
      expect(one(fixture, 'amount-mode')?.textContent).toContain('Manual');
    });

    it('shows every amount as text while automatic', async () => {
      const { fixture } = setup({ manual: false });
      await settle(fixture);

      expect(all(fixture, 'breakdown-amount-input')).toHaveLength(0);
    });

    it('turns every amount into an input while manual, and writes what is typed to its own row', async () => {
      const { fixture, model } = setup({ manual: true });
      await settle(fixture);

      const inputs = all(fixture, 'breakdown-amount-input') as HTMLInputElement[];
      expect(inputs).toHaveLength(2);
      expect(Number(inputs[0].value)).toBe(31.5);

      inputs[1].value = '5.25';
      inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
      await settle(fixture);

      expect(model().taxBreakdowns.map(({ key, amount }) => [key, amount])).toEqual([
        ['tax-21', 31.5],
        ['tax-10', 5.25],
      ]);
    });
  });

  describe('total', () => {
    it('is the total that was read and is never an input, not even while editing', async () => {
      const { fixture } = setup({ manual: true, view: viewOf({ totalAmount: 240 }) });
      await settle(fixture);

      expect(one(fixture, 'total')?.textContent).toContain('240,00');
      expect(one(fixture, 'total')?.querySelector('input')).toBeNull();
    });

    it('warns with the calculated and the read total when they differ, without any blocking', async () => {
      const view = viewOf({
        expectedTotalAmount: 236.5,
        totalAmount: 240,
        warnings: groupReviewWarnings([
          { code: 'TOTAL_AMOUNT_MISMATCH', rowKind: null, rowId: null, detail: {} },
        ] as never),
      });
      const { fixture } = setup({ view });
      await settle(fixture);

      const warning = one(fixture, 'total-warning');
      expect(warning?.textContent).toContain('236,50');
      expect(warning?.textContent).toContain('240,00');
    });

    it('shows no total warning when the backend raised none', async () => {
      const { fixture } = setup();
      await settle(fixture);

      expect(one(fixture, 'total-warning')).toBeNull();
    });
  });

  describe('tax column', () => {
    const rowsView = (rows: Partial<PurchaseInvoiceReviewView['taxBreakdowns'][number]>[]) =>
      viewOf({
        taxBreakdowns: rows.map((row, index) => ({
          key: `k-${index}`,
          taxId: null,
          label: null,
          percentage: null,
          base: 10,
          amount: 1,
          ...row,
        })) as never,
      });

    it('names a catalog row with the name of the catalog tax, even when the row has no label', async () => {
      const view = rowsView([{ taxId: 'tax-7', percentage: 7 }]);
      const { fixture } = setup({ view, taxNames: { 'tax-7': 'IGIC 7%' } });
      await settle(fixture);

      expect(all(fixture, 'breakdown-row')[0].textContent).toContain('IGIC 7%');
    });

    it('keeps the label and percentage a stored row carries when the catalog does not know it', async () => {
      const view = rowsView([{ label: 'Odd tax', percentage: 7.5 }]);
      const { fixture } = setup({ view });
      await settle(fixture);

      expect(all(fixture, 'breakdown-row')[0].textContent).toContain('Odd tax 7.5%');
    });

    it('says the tax is unidentified when the row has neither a tax nor a percentage', async () => {
      const { fixture } = setup({ view: rowsView([{}]) });
      await settle(fixture);

      const cell = all(fixture, 'breakdown-row')[0].textContent!;
      expect(cell).toContain('Unidentified tax');
      expect(cell).not.toContain('%');
    });
  });

  describe('row warnings', () => {
    it('shows what was expected and what was read beside the row that does not add up', async () => {
      const view = viewOf({
        warnings: groupReviewWarnings([
          {
            code: 'TAX_AMOUNT_MISMATCH',
            rowKind: 'TAX_BREAKDOWN',
            rowId: 'tax-21',
            detail: { base: 150, expectedAmount: 31.5, readAmount: 33, tolerance: 0.02 },
          },
        ] as never),
      });
      const { fixture } = setup({ view, manual: true });
      await settle(fixture);

      const rows = all(fixture, 'breakdown-row');
      const warning = rows[0].querySelector('[data-testid="breakdown-warning"]');
      expect(warning?.textContent).toContain('31,50');
      expect(warning?.textContent).toContain('33,00');
      expect(rows[1].querySelector('[data-testid="breakdown-warning"]')).toBeNull();
    });

    it('flags a row whose tax is not in the catalog', async () => {
      const view = viewOf({
        warnings: groupReviewWarnings([
          { code: 'TAX_UNMATCHED', rowKind: 'TAX_BREAKDOWN', rowId: 'tax-10', detail: {} },
        ] as never),
      });
      const { fixture } = setup({ view });
      await settle(fixture);

      const rows = all(fixture, 'breakdown-row');
      expect(rows[1].querySelector('[data-testid="breakdown-warning"]')?.textContent).toContain(
        'catalog',
      );
    });
  });
});
