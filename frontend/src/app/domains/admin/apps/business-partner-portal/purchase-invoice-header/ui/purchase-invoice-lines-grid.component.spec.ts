import { CdkDropList } from '@angular/cdk/drag-drop';
import '@angular/compiler';
import { signal, type WritableSignal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { By } from '@angular/platform-browser';
import { MultipleSearchSelect, type CustomFieldCaptureGroup } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import scopeEn from '../../../../../../../../public/i18n/business-partner-portal/en.json';
import {
  groupReviewWarnings,
  type PurchaseInvoiceReviewView,
  type ReviewPositionModel,
} from '../data-access/purchase-invoice-review.derive';
import { PurchaseInvoiceLinesGrid } from './purchase-invoice-lines-grid.component';

// jsdom has no scrollIntoView / ResizeObserver, which the combobox and the overlays use.
Element.prototype.scrollIntoView ??= () => undefined;
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const position = (overrides: Partial<ReviewPositionModel> = {}): ReviewPositionModel => ({
  id: 'pos-1',
  positionNumber: 1,
  description: 'Hosting',
  productCode: 'P-1',
  quantity: 5,
  unitPrice: 10,
  discountPercent: 0,
  discountAmount: 0,
  discountSource: 'percent',
  positionTotal: 50,
  taxes: [
    { id: 'ptx-1', taxId: 'tax-21', label: 'VAT', percentage: 21, amount: 10.5 },
    { id: 'ptx-u', taxId: null, label: 'Odd tax', percentage: 7.5, amount: 3.75 },
  ],
  customFieldValues: { 'def-line': 'CC-1' },
  customFieldSeed: { 'def-line': 'CC-1' },
  ...overrides,
});

const TAX_OPTIONS = [
  { value: 'tax-21', label: 'VAT 21%', group: 'VAT' },
  { value: 'tax-irpf', label: 'IRPF 15%', group: 'Withholdings' },
];

const LINE_GROUPS: CustomFieldCaptureGroup[] = [
  {
    groupId: 'g-1',
    rowId: 1,
    label: 'Costs',
    definitions: [
      { definitionId: 'def-line', rowId: 1, type: 'text', label: 'Cost center', required: false },
    ],
  },
];

interface Events {
  added: number;
  removed: string[];
  moved: { previousIndex: number; currentIndex: number }[];
  taxes: { positionId: string; taxIds: string[] }[];
  unmatchedRemoved: { positionId: string; taxRowId: string }[];
}

function setup(
  options: {
    positions?: ReviewPositionModel[];
    mode?: 'view' | 'edit';
    groups?: CustomFieldCaptureGroup[];
    view?: PurchaseInvoiceReviewView | null;
    taxNames?: Record<string, string>;
  } = {},
) {
  TestBed.configureTestingModule({
    imports: [
      PurchaseInvoiceLinesGrid,
      TranslocoTestingModule.forRoot({
        langs: { en: { 'business-partner-portal': scopeEn } },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
  });
  const model: WritableSignal<{ positions: ReviewPositionModel[] }> = signal({
    positions: options.positions ?? [
      position(),
      position({
        id: 'pos-2',
        positionNumber: 2,
        description: 'Support',
        taxes: [],
        positionTotal: 20,
      }),
    ],
  });
  const fields = TestBed.runInInjectionContext(() => form(model));
  const fixture = TestBed.createComponent(PurchaseInvoiceLinesGrid);
  fixture.componentRef.setInput('positions', fields.positions);
  fixture.componentRef.setInput('mode', options.mode ?? 'edit');
  fixture.componentRef.setInput('taxOptions', TAX_OPTIONS);
  fixture.componentRef.setInput('lineGroups', options.groups ?? []);
  fixture.componentRef.setInput('view', options.view ?? null);
  fixture.componentRef.setInput('taxNames', options.taxNames ?? {});
  const events: Events = { added: 0, removed: [], moved: [], taxes: [], unmatchedRemoved: [] };
  const grid = fixture.componentInstance;
  grid.lineAdd.subscribe(() => events.added++);
  grid.lineRemove.subscribe((id) => events.removed.push(id));
  grid.lineMove.subscribe((move) => events.moved.push(move));
  grid.taxesChange.subscribe((change) => events.taxes.push(change));
  grid.unmatchedTaxRemove.subscribe((removal) => events.unmatchedRemoved.push(removal));

  return { fixture, model, events };
}

const settle = async (fixture: ComponentFixture<unknown>) => {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
};

const all = (fixture: ComponentFixture<unknown>, testId: string) =>
  Array.from(fixture.nativeElement.querySelectorAll(`[data-testid="${testId}"]`)) as HTMLElement[];

const one = (root: ParentNode, testId: string) =>
  root.querySelector(`[data-testid="${testId}"]`) as HTMLElement | null;

const body = (testId: string) =>
  Array.from(document.body.querySelectorAll(`[data-testid="${testId}"]`)) as HTMLElement[];

const type = async (fixture: ComponentFixture<unknown>, input: HTMLInputElement, value: string) => {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await settle(fixture);
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('PurchaseInvoiceLinesGrid', () => {
  describe('edit mode', () => {
    it('shows one row per line, in order, with the description as an input bound to the form', async () => {
      const { fixture, model } = setup();
      await settle(fixture);

      const rows = all(fixture, 'line-row');
      expect(rows).toHaveLength(2);
      const description = one(rows[0], 'line-description') as HTMLInputElement;
      expect(description.value).toBe('Hosting');

      await type(fixture, description, 'Cloud hosting');

      expect(model().positions[0]).toMatchObject({ description: 'Cloud hosting' });
      expect(model().positions[1]).toMatchObject({ description: 'Support' });
    });

    it('shows the line amount as read-only text, never as an input', async () => {
      const { fixture } = setup();
      await settle(fixture);

      const first = all(fixture, 'line-row')[0];
      expect(one(first, 'line-amount')?.tagName).not.toBe('INPUT');
      expect(one(first, 'line-amount')?.textContent).toContain('50,00');
    });

    it('edits quantity and unit price as inputs bound to the form', async () => {
      const { fixture, model } = setup();
      await settle(fixture);
      const first = all(fixture, 'line-row')[0];

      expect(Number((one(first, 'line-quantity') as HTMLInputElement).value)).toBe(5);
      expect(Number((one(first, 'line-unit-price') as HTMLInputElement).value)).toBe(10);

      await type(fixture, one(first, 'line-quantity') as HTMLInputElement, '3');
      await type(fixture, one(first, 'line-unit-price') as HTMLInputElement, '12.5');

      expect(model().positions[0]).toMatchObject({ quantity: 3, unitPrice: 12.5 });
      expect(model().positions[1]).toMatchObject({ quantity: 5, unitPrice: 10 });
    });

    it('keeps the product code as text under the description, and no quantity x price hint', async () => {
      const { fixture } = setup();
      await settle(fixture);

      const first = all(fixture, 'line-row')[0];
      expect(first.textContent).toContain('P-1');
      expect(first.textContent).not.toContain('×');
    });

    it('asks to add a line', async () => {
      const { fixture, events } = setup();
      await settle(fixture);

      one(fixture.nativeElement, 'add-line')!.click();

      expect(events.added).toBe(1);
    });

    it('asks to delete the line whose trash button was used, with no menu in between', async () => {
      const { fixture, events } = setup();
      await settle(fixture);

      expect(all(fixture, 'line-delete')[1].getAttribute('aria-label')).toBe(
        scopeEn['purchase-invoice-header'].DeleteLine,
      );
      all(fixture, 'line-delete')[1].click();

      expect(events.removed).toEqual(['pos-2']);
    });

    it('reports where a row was dropped, and nothing for a drop in place', async () => {
      const { fixture, events } = setup();
      await settle(fixture);
      const dropList = fixture.debugElement.query(By.directive(CdkDropList));

      dropList.triggerEventHandler('cdkDropListDropped', { previousIndex: 0, currentIndex: 1 });
      dropList.triggerEventHandler('cdkDropListDropped', { previousIndex: 1, currentIndex: 1 });

      expect(events.moved).toEqual([{ previousIndex: 0, currentIndex: 1 }]);
    });

    it('moves a row with the arrow keys on its handle', async () => {
      const { fixture, events } = setup();
      await settle(fixture);
      const handles = all(fixture, 'line-handle');

      handles[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      handles[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));

      // The first row cannot go further up.
      expect(events.moved).toEqual([{ previousIndex: 1, currentIndex: 0 }]);
    });
  });

  describe('optional columns', () => {
    const plain = (overrides: Partial<ReviewPositionModel> = {}) =>
      position({ quantity: 1, unitPrice: 100, positionTotal: 100, ...overrides });
    const discounted = { discountPercent: 10, discountAmount: 10, positionTotal: 90 };
    const header = (fixture: ComponentFixture<unknown>) =>
      Array.from(fixture.nativeElement.querySelectorAll('thead th')).map((th) =>
        (th as HTMLElement).textContent?.trim(),
      );
    // The test id sits on the label that wraps the switch; the switch is its inner button.
    const switchOf = (testId: string) =>
      body(testId)[0]?.querySelector<HTMLButtonElement>('button[role="switch"]');
    const openOptions = async (fixture: ComponentFixture<unknown>) => {
      one(fixture.nativeElement, 'line-columns-options')!.click();
      await settle(fixture);
    };

    it('hides quantity, unit price and discount while every line has quantity 1 and no discount', async () => {
      const { fixture } = setup({
        positions: [plain(), plain({ id: 'pos-2', positionNumber: 2 })],
      });
      await settle(fixture);

      expect(all(fixture, 'line-quantity')).toHaveLength(0);
      expect(all(fixture, 'line-unit-price')).toHaveLength(0);
      expect(all(fixture, 'line-discount-percent')).toHaveLength(0);
      expect(all(fixture, 'line-discount-amount')).toHaveLength(0);
      expect(header(fixture)).not.toContain(scopeEn['purchase-invoice-header'].ColumnQuantity);
    });

    it('shows quantity and unit price, but not the discount, when a line has a quantity other than 1', async () => {
      const { fixture } = setup({ positions: [plain(), plain({ id: 'pos-2', quantity: 2 })] });
      await settle(fixture);

      expect(all(fixture, 'line-quantity')).toHaveLength(2);
      expect(all(fixture, 'line-unit-price')).toHaveLength(2);
      expect(all(fixture, 'line-discount-percent')).toHaveLength(0);
    });

    it('shows every optional column when a line has a discount', async () => {
      const { fixture } = setup({ positions: [plain(), plain({ id: 'pos-2', ...discounted })] });
      await settle(fixture);

      expect(all(fixture, 'line-quantity')).toHaveLength(2);
      expect(all(fixture, 'line-discount-percent')).toHaveLength(2);
      expect(all(fixture, 'line-discount-amount')).toHaveLength(2);
      expect(header(fixture)).toEqual(
        expect.arrayContaining([
          scopeEn['purchase-invoice-header'].ColumnQuantity,
          scopeEn['purchase-invoice-header'].ColumnUnitPrice,
          scopeEn['purchase-invoice-header'].ColumnDiscountPercent,
          scopeEn['purchase-invoice-header'].ColumnDiscountAmount,
        ]),
      );
    });

    it('shows the columns as text in view mode, with the same visibility rule', async () => {
      const { fixture } = setup({
        mode: 'view',
        positions: [plain(), plain({ id: 'pos-2', ...discounted })],
      });
      await settle(fixture);

      const second = all(fixture, 'line-row')[1];
      expect(one(second, 'line-quantity')?.textContent).toContain('1');
      expect(one(second, 'line-unit-price')?.textContent).toContain('100,00');
      expect(one(second, 'line-discount-percent')?.textContent).toContain('10');
      expect(one(second, 'line-discount-amount')?.textContent).toContain('10,00');
      expect(one(second, 'line-amount')?.textContent).toContain('90,00');
      expect(second.querySelectorAll('input')).toHaveLength(0);
    });

    it('edits both discount figures, and records the one typed last as the source', async () => {
      const { fixture, model } = setup({ positions: [plain({ ...discounted })] });
      await settle(fixture);
      const row = all(fixture, 'line-row')[0];

      await type(fixture, one(row, 'line-discount-amount') as HTMLInputElement, '25');
      expect(model().positions[0]).toMatchObject({ discountAmount: 25, discountSource: 'amount' });

      await type(fixture, one(row, 'line-discount-percent') as HTMLInputElement, '5');
      expect(model().positions[0]).toMatchObject({ discountPercent: 5, discountSource: 'percent' });
    });

    /* #region AI customizations */
    it('holds a 4-decimal discount amount as typed and lets the input step by 0.0001', async () => {
      const { fixture, model } = setup({ positions: [plain({ ...discounted })] });
      await settle(fixture);
      const input = one(all(fixture, 'line-row')[0], 'line-discount-amount') as HTMLInputElement;

      await type(fixture, input, '12.3456');

      expect(input.step).toBe('0.0001');
      expect(model().positions[0].discountAmount).toBe(12.3456);
    });

    it('shows a 4-decimal unit price rounded to cents in view mode while the value keeps 4', async () => {
      const { fixture, model } = setup({
        mode: 'view',
        positions: [plain({ quantity: 2, unitPrice: 818.1818, positionTotal: 1636.3636 })],
      });
      await settle(fixture);

      expect(one(all(fixture, 'line-row')[0], 'line-unit-price')?.textContent).toContain('818,18');
      expect(model().positions[0].unitPrice).toBe(818.1818);
    });
    /* #endregion AI customizations */

    it('does not change the source when only a different field is typed', async () => {
      const { fixture, model } = setup({ positions: [plain({ ...discounted })] });
      await settle(fixture);

      await type(
        fixture,
        one(all(fixture, 'line-row')[0], 'line-quantity') as HTMLInputElement,
        '2',
      );

      expect(model().positions[0].discountSource).toBe('percent');
    });

    it('lets the person show the columns of a clean invoice from the options control', async () => {
      const { fixture } = setup({ positions: [plain()] });
      await settle(fixture);

      await openOptions(fixture);
      switchOf('columns-quantity-price-toggle')!.click();
      await settle(fixture);

      expect(all(fixture, 'line-quantity')).toHaveLength(1);
      expect(all(fixture, 'line-discount-percent')).toHaveLength(0);
    });

    it('disables the quantity and unit price toggle, with its own reason, while a line has a quantity other than 1', async () => {
      const { fixture } = setup({ positions: [plain({ quantity: 3 })] });
      await settle(fixture);
      expect(all(fixture, 'line-quantity')).toHaveLength(1);

      await openOptions(fixture);

      expect(switchOf('columns-quantity-price-toggle')!.disabled).toBe(true);
      expect(switchOf('columns-discount-toggle')!.disabled).toBe(false);
      expect(body('columns-lock-reason')[0].textContent).toContain(
        scopeEn['purchase-invoice-header'].ColumnsLockedByQuantity,
      );
      expect(body('columns-lock-reason')[0].textContent).not.toContain(
        scopeEn['purchase-invoice-header'].ColumnsLockedByDiscount,
      );
      switchOf('columns-quantity-price-toggle')!.click();
      await settle(fixture);
      expect(all(fixture, 'line-quantity')).toHaveLength(1);
    });

    it('releases the quantity lock once every quantity is back to 1', async () => {
      const { fixture } = setup({ positions: [plain({ quantity: 3 })] });
      await settle(fixture);
      await type(
        fixture,
        one(all(fixture, 'line-row')[0], 'line-quantity') as HTMLInputElement,
        '1',
      );

      await openOptions(fixture);

      expect(switchOf('columns-quantity-price-toggle')!.disabled).toBe(false);
      expect(body('columns-lock-reason')).toHaveLength(0);
    });

    it('keeps the quantity and unit price columns visible while a quantity is not 1, even after the person hid them', async () => {
      const { fixture } = setup({ positions: [plain()] });
      await settle(fixture);
      await openOptions(fixture);
      switchOf('columns-quantity-price-toggle')!.click();
      await settle(fixture);
      switchOf('columns-quantity-price-toggle')!.click();
      switchOf('columns-discount-toggle')!.click();
      await settle(fixture);
      const row = () => all(fixture, 'line-row')[0];
      await type(fixture, one(row(), 'line-discount-percent') as HTMLInputElement, '10');
      await type(fixture, one(row(), 'line-quantity') as HTMLInputElement, '3');

      await type(fixture, one(row(), 'line-discount-percent') as HTMLInputElement, '0');

      expect(all(fixture, 'line-quantity')).toHaveLength(1);
      expect(one(row(), 'line-amount')?.tagName).not.toBe('INPUT');
    });

    it('shows only the discount reason when both locks apply', async () => {
      const { fixture } = setup({ positions: [plain({ quantity: 3, ...discounted })] });
      await settle(fixture);

      await openOptions(fixture);

      expect(body('columns-lock-reason')).toHaveLength(1);
      expect(body('columns-lock-reason')[0].textContent).toContain(
        scopeEn['purchase-invoice-header'].ColumnsLockedByDiscount,
      );
    });

    describe('amount typed while quantity and unit price are hidden', () => {
      it('is an input bound to the unit price, and typing sets quantity 1, no discount, source percent', async () => {
        const { fixture, model } = setup({
          positions: [
            plain({ discountSource: 'amount', discountPercent: null, discountAmount: null }),
          ],
        });
        await settle(fixture);
        const row = all(fixture, 'line-row')[0];
        const amount = one(row, 'line-amount') as HTMLInputElement;

        expect(amount.tagName).toBe('INPUT');
        expect(Number(amount.value)).toBe(100);

        await type(fixture, amount, '75.5');

        expect(model().positions[0]).toMatchObject({
          quantity: 1,
          unitPrice: 75.5,
          discountPercent: 0,
          discountAmount: 0,
          discountSource: 'percent',
        });
      });

      it('keeps what is typed when the preview writes the line amount back', async () => {
        const { fixture, model } = setup({ positions: [plain()] });
        await settle(fixture);
        const amount = one(all(fixture, 'line-row')[0], 'line-amount') as HTMLInputElement;

        await type(fixture, amount, '75.5');
        model.update(({ positions }) => ({
          // A different figure than the one typed: a write-back that reached the input would show it.
          positions: positions.map((line) => ({ ...line, positionTotal: 80 })),
        }));
        await settle(fixture);

        expect(Number(amount.value)).toBe(75.5);
        expect(model().positions[0].unitPrice).toBe(75.5);
      });

      it('stays read-only text while the quantity and unit price columns are visible', async () => {
        const { fixture } = setup({ positions: [plain({ quantity: 2, positionTotal: 200 })] });
        await settle(fixture);

        expect(one(all(fixture, 'line-row')[0], 'line-amount')?.tagName).not.toBe('INPUT');
      });

      it('is text in view mode', async () => {
        const { fixture } = setup({ positions: [plain()], mode: 'view' });
        await settle(fixture);

        expect(one(all(fixture, 'line-row')[0], 'line-amount')?.tagName).not.toBe('INPUT');
      });

      it('becomes read-only again when a discount is typed in a visible discount column', async () => {
        const { fixture } = setup({ positions: [plain()] });
        await settle(fixture);
        await openOptions(fixture);
        switchOf('columns-discount-toggle')!.click();
        await settle(fixture);
        const row = all(fixture, 'line-row')[0];
        expect(all(fixture, 'line-quantity')).toHaveLength(0);
        expect(one(row, 'line-amount')?.tagName).toBe('INPUT');

        await type(fixture, one(row, 'line-discount-percent') as HTMLInputElement, '10');

        expect(all(fixture, 'line-quantity')).toHaveLength(1);
        expect(one(all(fixture, 'line-row')[0], 'line-amount')?.tagName).not.toBe('INPUT');
      });
    });

    it('disables both toggles, with the reason, while a line has a discount', async () => {
      const { fixture } = setup({ positions: [plain({ ...discounted })] });
      await settle(fixture);

      await openOptions(fixture);

      expect(switchOf('columns-quantity-price-toggle')!.disabled).toBe(true);
      expect(switchOf('columns-discount-toggle')!.disabled).toBe(true);
      expect(body('columns-lock-reason').length).toBeGreaterThan(0);
      expect(body('columns-lock-reason')[0].textContent).toContain(
        scopeEn['purchase-invoice-header'].ColumnsLockedByDiscount,
      );
    });

    it('does not show the reason when no line has a discount', async () => {
      const { fixture } = setup({ positions: [plain()] });
      await settle(fixture);

      await openOptions(fixture);

      expect(body('columns-lock-reason')).toHaveLength(0);
    });

    it('keeps a column visible while its value is being edited down to the neutral one', async () => {
      const { fixture, model } = setup({ positions: [plain({ quantity: 2 })] });
      await settle(fixture);

      await type(
        fixture,
        one(all(fixture, 'line-row')[0], 'line-quantity') as HTMLInputElement,
        '1',
      );

      expect(model().positions[0].quantity).toBe(1);
      expect(all(fixture, 'line-quantity')).toHaveLength(1);
    });
  });

  describe('taxes', () => {
    it('offers the catalog taxes and selects the catalog ones the line carries, leaving the unmatched out', async () => {
      const { fixture } = setup();
      await settle(fixture);

      const selector = fixture.debugElement.query(By.directive(MultipleSearchSelect))
        .componentInstance as MultipleSearchSelect;
      expect(selector.options()).toEqual(TAX_OPTIONS);
      expect(selector.value()).toEqual(['tax-21']);
    });

    it('reports the taxes picked for a line', async () => {
      const { fixture, events } = setup();
      await settle(fixture);
      const selectors = fixture.debugElement.queryAll(By.directive(MultipleSearchSelect));

      (selectors[1].componentInstance as MultipleSearchSelect).value.set(['tax-4']);
      await settle(fixture);

      expect(events.taxes).toEqual([{ positionId: 'pos-2', taxIds: ['tax-4'] }]);
    });

    it('shows a tax read from the document that matches no catalog entry as a chip with its percentage, and lets it be removed', async () => {
      const { fixture, events } = setup();
      await settle(fixture);

      const chip = one(fixture.nativeElement, 'unmatched-tax')!;
      expect(chip.textContent).toContain('Odd tax');
      expect(chip.textContent).toContain('7.5%');

      one(chip, 'unmatched-tax-remove')!.click();

      expect(events.unmatchedRemoved).toEqual([{ positionId: 'pos-1', taxRowId: 'ptx-u' }]);
    });

    it('shows the amount the backend derived for each tax of a line, and no warning text under the line', async () => {
      const view = {
        positions: [
          {
            id: 'pos-1',
            taxes: [
              { id: 'ptx-1', taxId: 'tax-21', label: 'VAT', percentage: 21, amount: 10.5 },
              { id: 'ptx-u', taxId: null, label: 'Odd tax', percentage: 7.5, amount: 3.75 },
            ],
          },
          { id: 'pos-2', taxes: [] },
        ],
        warnings: groupReviewWarnings([
          {
            code: 'TAX_UNMATCHED',
            rowKind: 'POSITION_TAX',
            rowId: 'ptx-u',
            detail: { rowKind: 'POSITION_TAX', rowId: 'ptx-u', percentage: 7.5, sent: {} },
          },
        ] as never),
      } as unknown as PurchaseInvoiceReviewView;
      const { fixture } = setup({ view });
      await settle(fixture);

      const amounts = all(fixture, 'line-tax-amount').map((el) => el.textContent?.trim());
      expect(amounts).toEqual(['10,50', '3,75']);
      expect(all(fixture, 'line-tax-warning')).toEqual([]);
    });
  });

  describe('line tax warnings', () => {
    const IGIC = { id: 'ptx-u', taxId: null, label: 'IGIC', percentage: 0, amount: 0 };
    const manyLines = (count: number) =>
      Array.from({ length: count }, (_, index) =>
        position({
          id: `pos-${index}`,
          positionNumber: index + 1,
          taxes: [{ ...IGIC, id: `ptx-${index}` }],
        }),
      );
    const viewOf = (positions: ReviewPositionModel[], warnings: unknown[]) =>
      ({
        positions: positions.map(({ id, taxes }) => ({ id, taxes })),
        warnings: groupReviewWarnings(warnings as never),
      }) as unknown as PurchaseInvoiceReviewView;
    const unmatchedOn = (rowId: string) => ({
      code: 'TAX_UNMATCHED',
      rowKind: 'POSITION_TAX',
      rowId,
      detail: { rowKind: 'POSITION_TAX', rowId, percentage: 0, sent: {} },
    });
    const withCode = (code: string, rowId: string, detail: Record<string, unknown> = {}) => ({
      code,
      rowKind: 'POSITION_TAX',
      rowId,
      detail: { rowKind: 'POSITION_TAX', rowId, percentage: 0, ...detail },
    });

    it.each(['view', 'edit'] as const)(
      'writes one summary row per cause with the line count, not one text per line, in %s mode',
      async (mode) => {
        const positions = manyLines(3);
        const view = viewOf(
          positions,
          positions.map(({ id }) => unmatchedOn(id.replace('pos', 'ptx'))),
        );
        const { fixture } = setup({ mode, positions, view });
        await settle(fixture);

        const summary = all(fixture, 'line-tax-warnings-summary');
        const rows = all(fixture, 'line-tax-warnings-summary-row');
        expect(summary).toHaveLength(1);
        expect(summary[0].getAttribute('role')).toBe('alert');
        expect(rows).toHaveLength(1);
        expect(rows[0].textContent).toContain('IGIC 0%');
        expect(rows[0].textContent).toContain('not in the tax catalog');
        expect(rows[0].textContent).toContain('3 lines');
        expect(all(fixture, 'line-tax-warning')).toEqual([]);
      },
    );

    it('groups amount mismatches with different figures into one generic row, figures in the badges', async () => {
      const positions = manyLines(2);
      const view = viewOf(positions, [
        withCode('TAX_AMOUNT_MISMATCH', 'ptx-0', { expectedAmount: 1, readAmount: 2 }),
        withCode('TAX_AMOUNT_MISMATCH', 'ptx-1', { expectedAmount: 5, readAmount: 9 }),
      ]);
      const { fixture } = setup({ mode: 'view', positions, view });
      await settle(fixture);

      const rows = all(fixture, 'line-tax-warnings-summary-row');
      expect(rows).toHaveLength(1);
      expect(rows[0].textContent).toContain('does not match its base and rate');
      expect(rows[0].textContent).not.toContain('Expected');
      expect(rows[0].textContent).toContain('2 lines');
      const reasons = all(fixture, 'unmatched-tax').map(
        (badge) => badge.querySelector('.sr-only')!.textContent,
      );
      expect(reasons[0]).toContain('Expected 1');
      expect(reasons[1]).toContain('Expected 5');
    });

    it('says an ambiguous tax matches several catalog taxes, not that it is missing', async () => {
      const positions = manyLines(1);
      const view = viewOf(positions, [withCode('TAX_AMBIGUOUS', 'ptx-0')]);
      const { fixture } = setup({ mode: 'view', positions, view });
      await settle(fixture);

      const row = one(fixture.nativeElement, 'line-tax-warnings-summary-row')!.textContent;
      expect(row).toContain('matches several catalog taxes');
      expect(row).not.toContain('not in the tax catalog');
      const [warned] = all(fixture, 'unmatched-tax');
      expect(warned.querySelector('.sr-only')!.textContent).toContain('several catalog taxes');
    });

    it('says "1 line" in the singular', async () => {
      const positions = manyLines(1);
      const { fixture } = setup({ positions, view: viewOf(positions, [unmatchedOn('ptx-0')]) });
      await settle(fixture);

      const text = one(fixture.nativeElement, 'line-tax-warnings-summary-row')!.textContent;
      expect(text).toContain('1 line');
      expect(text).not.toContain('1 lines');
    });

    it('marks the warned badge and carries the reason inside it', async () => {
      const positions = manyLines(2);
      const { fixture } = setup({
        mode: 'view',
        positions,
        view: viewOf(positions, [unmatchedOn('ptx-0')]),
      });
      await settle(fixture);

      const [warned, clean] = all(fixture, 'unmatched-tax');
      expect(warned.querySelector('.sr-only')!.textContent).toContain('not in the tax catalog');
      expect(warned.getAttribute('tabindex')).toBe('0');
      expect(warned.getAttribute('data-variant')).toBe('destructive');
      expect(warned.querySelector('ng-icon')).not.toBeNull();
      expect(warned.getAttribute('aria-describedby')).toBeNull();
      expect(clean.querySelector('.sr-only')).toBeNull();
      expect(clean.getAttribute('tabindex')).toBeNull();
      expect(clean.getAttribute('data-variant')).toBe('secondary');
    });

    it('keeps the remove button of a warned unmatched tax working', async () => {
      const positions = manyLines(1);
      const { fixture, events } = setup({
        mode: 'edit',
        positions,
        view: viewOf(positions, [unmatchedOn('ptx-0')]),
      });
      await settle(fixture);

      one(fixture.nativeElement, 'unmatched-tax-remove')!.click();

      expect(events.unmatchedRemoved).toEqual([{ positionId: 'pos-0', taxRowId: 'ptx-0' }]);
    });

    it.each(['view', 'edit'] as const)(
      'marks a warned catalog tax badge too, in %s mode',
      async (mode) => {
        const positions = [
          position({
            taxes: [
              { id: 'ptx-1', taxId: 'tax-21', label: 'VAT', percentage: 21, amount: 10.5 },
              { id: 'ptx-2', taxId: 'tax-10', label: 'VAT', percentage: 10, amount: 5 },
            ],
          }),
        ];
        const { fixture } = setup({
          mode,
          positions,
          view: viewOf(positions, [unmatchedOn('ptx-1')]),
          taxNames: { 'tax-21': 'VAT', 'tax-10': 'VAT' },
        });
        await settle(fixture);

        const badges = Array.from(
          fixture.nativeElement.querySelectorAll('[data-slot="badge"]'),
        ) as HTMLElement[];
        const warned = badges.find((b) => b.textContent!.includes('VAT 21%'))!;
        const clean = badges.find((b) => b.textContent!.includes('VAT 10%'));
        expect(warned.getAttribute('data-variant')).toBe('destructive');
        expect(warned.querySelector('ng-icon')).not.toBeNull();
        expect(warned.querySelector('.sr-only')!.textContent).toContain('not in the tax catalog');
        expect(warned.getAttribute('aria-describedby')).toBeNull();
        expect(warned.getAttribute('tabindex')).toBe('0');
        // Edit mode keeps a clean catalog tax as plain muted text, not a badge.
        if (mode === 'view') {
          expect(clean!.getAttribute('tabindex')).toBeNull();
          expect(clean!.querySelector('.sr-only')).toBeNull();
        } else {
          expect(clean).toBeUndefined();
        }
      },
    );

    it('shows no summary when no line tax has a warning', async () => {
      const positions = manyLines(2);
      const { fixture } = setup({ positions, view: viewOf(positions, []) });
      await settle(fixture);

      expect(all(fixture, 'line-tax-warnings-summary')).toEqual([]);
    });
  });

  describe('catalog tax names', () => {
    const unnamed = () => [
      position({
        taxes: [{ id: 'ptx-1', taxId: 'tax-21', label: null, percentage: 21, amount: 10.5 }],
      }),
    ];

    it.each(['edit', 'view'] as const)(
      'names a catalog tax, which stores no label, with the catalog name in %s mode',
      async (mode) => {
        const { fixture } = setup({
          mode,
          positions: unnamed(),
          taxNames: { 'tax-21': 'Standard VAT' },
        });
        await settle(fixture);

        expect(all(fixture, 'line-row')[0].textContent).toContain('Standard VAT 21%');
      },
    );

    it('falls back to the percentage alone when there is no name at all', async () => {
      const { fixture } = setup({ mode: 'view', positions: unnamed() });
      await settle(fixture);

      expect(all(fixture, 'line-row')[0].textContent).not.toContain('null');
      expect(all(fixture, 'line-row')[0].textContent).toContain('21%');
    });

    it('falls back to the stored label when the catalog has no name for it', async () => {
      const { fixture } = setup({ mode: 'view' });
      await settle(fixture);

      expect(all(fixture, 'line-row')[0].textContent).toContain('VAT 21%');
    });
  });

  describe('custom fields of a line', () => {
    const MIXED_GROUPS: CustomFieldCaptureGroup[] = [
      {
        groupId: 'g-1',
        rowId: 1,
        label: 'Costs',
        definitions: [
          { definitionId: 'd-text', rowId: 1, type: 'text', label: 'Text', required: false },
          { definitionId: 'd-num', rowId: 2, type: 'number', label: 'Number', required: false },
          { definitionId: 'd-bool', rowId: 3, type: 'boolean', label: 'Flag', required: false },
          {
            definitionId: 'd-multi',
            rowId: 4,
            type: 'multiselect',
            label: 'Multi',
            required: false,
          },
        ],
      },
    ];
    const toggle = (fixture: ComponentFixture<unknown>, index: number) =>
      all(fixture, 'line-custom-fields-toggle')[index];

    it('opens and closes a panel under the row, with the capture form of the line definitions', async () => {
      const { fixture } = setup({ groups: LINE_GROUPS });
      await settle(fixture);
      expect(all(fixture, 'line-custom-fields')).toHaveLength(0);
      expect(toggle(fixture, 0).getAttribute('aria-expanded')).toBe('false');

      toggle(fixture, 0).click();
      await settle(fixture);

      const panels = all(fixture, 'line-custom-fields');
      expect(panels).toHaveLength(1);
      expect(panels[0].textContent).toContain('Cost center');
      expect(panels[0].querySelector<HTMLInputElement>('input')?.value).toBe('CC-1');
      expect(toggle(fixture, 0).getAttribute('aria-expanded')).toBe('true');
      expect(toggle(fixture, 1).getAttribute('aria-expanded')).toBe('false');

      toggle(fixture, 0).click();
      await settle(fixture);

      expect(all(fixture, 'line-custom-fields')).toHaveLength(0);
    });

    it('has no custom-fields column nor toggle when the line has no definitions', async () => {
      const { fixture } = setup({ groups: [] });
      await settle(fixture);

      expect(all(fixture, 'line-custom-fields-toggle')).toHaveLength(0);
      expect(all(fixture, 'line-custom-fields-header')).toHaveLength(0);
      expect(all(fixture, 'line-delete')).toHaveLength(2);
    });

    it('counts the filled custom fields of each line in a badge, and shows none at zero', async () => {
      const { fixture } = setup({
        groups: MIXED_GROUPS,
        positions: [
          position({
            id: 'a',
            customFieldValues: { 'd-text': 'x', 'd-num': 0, 'd-bool': false, 'd-multi': ['o1'] },
          }),
          position({
            id: 'b',
            customFieldValues: { 'd-text': '   ', 'd-num': null, 'd-bool': true, 'd-multi': [] },
          }),
          position({ id: 'c', customFieldValues: { 'd-text': '', 'd-multi': [] } }),
          position({ id: 'd', customFieldValues: { unknown: 'ignored', 'd-text': 'y' } }),
        ],
      });
      await settle(fixture);

      const badge = (index: number) =>
        one(toggle(fixture, index), 'line-custom-fields-count')?.textContent?.trim() ?? null;
      expect(badge(0)).toBe('4');
      expect(badge(1)).toBe('1');
      expect(badge(2)).toBeNull();
      expect(badge(3)).toBe('1');
    });

    it('names the row toggle with the translated label, with the count when some field is filled', async () => {
      const { fixture } = setup({
        groups: MIXED_GROUPS,
        positions: [
          position({ id: 'a', customFieldValues: { 'd-text': 'x', 'd-num': 0 } }),
          position({ id: 'b', customFieldValues: {} }),
        ],
      });
      await settle(fixture);

      expect(toggle(fixture, 0).getAttribute('aria-label')).toBe('Custom fields (2 filled)');
      expect(toggle(fixture, 1).getAttribute('aria-label')).toBe('Custom fields');
    });

    it('shows an icon header with the translated name and a tooltip trigger instead of text', async () => {
      const { fixture } = setup({ groups: LINE_GROUPS });
      await settle(fixture);

      const header = all(fixture, 'line-custom-fields-header')[0];
      const trigger = header.querySelector('[data-testid="line-custom-fields-header-icon"]');
      expect(trigger?.getAttribute('aria-label')).toBe('Custom fields');
      expect(trigger?.querySelector('ng-icon')).not.toBeNull();
      expect(header.textContent?.trim()).toBe('');
    });

    it('keeps the expanded row spanning every column, in both modes', async () => {
      const edit = setup({ groups: LINE_GROUPS });
      await settle(edit.fixture);
      toggle(edit.fixture, 0).click();
      await settle(edit.fixture);
      const editColumns = edit.fixture.nativeElement.querySelectorAll('thead th').length;
      expect(
        all(edit.fixture, 'line-custom-fields')[0].querySelector('td')?.getAttribute('colspan'),
      ).toBe(String(editColumns));
      TestBed.resetTestingModule();

      const view = setup({ mode: 'view', groups: LINE_GROUPS });
      await settle(view.fixture);
      toggle(view.fixture, 0).click();
      await settle(view.fixture);
      const viewColumns = view.fixture.nativeElement.querySelectorAll('thead th').length;
      expect(
        all(view.fixture, 'line-custom-fields')[0].querySelector('td')?.getAttribute('colspan'),
      ).toBe(String(viewColumns));
      expect(viewColumns).toBeLessThan(editColumns);
    });
  });

  describe('read-only mode', () => {
    it('shows the same table as text: no inputs, no handle, no add button, no delete button', async () => {
      const { fixture } = setup({ mode: 'view', groups: LINE_GROUPS });
      await settle(fixture);

      const first = all(fixture, 'line-row')[0];
      expect(first.textContent).toContain('Hosting');
      expect(first.textContent).toContain('50,00');
      expect(first.querySelectorAll('input')).toHaveLength(0);
      expect(all(fixture, 'line-handle')).toHaveLength(0);
      expect(one(fixture.nativeElement, 'add-line')).toBeNull();
      expect(all(fixture, 'line-delete')).toHaveLength(0);
      expect(all(fixture, 'line-custom-fields-toggle')).toHaveLength(2);
    });

    it('shows the taxes of a line as chips instead of a selector', async () => {
      const { fixture } = setup({ mode: 'view' });
      await settle(fixture);

      expect(fixture.debugElement.query(By.directive(MultipleSearchSelect))).toBeNull();
      const first = all(fixture, 'line-row')[0];
      expect(first.textContent).toContain('VAT');
      expect(first.textContent).toContain('21%');
      expect(first.textContent).toContain('Odd tax');
      expect(one(first, 'unmatched-tax-remove')).toBeNull();
    });
  });

  it('does not make the repeater re-create every row when a row changes, moves or goes', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { fixture, model } = setup();
    await settle(fixture);

    await type(
      fixture,
      all(fixture, 'line-row')[0].querySelector(
        '[data-testid="line-description"]',
      ) as HTMLInputElement,
      'Cloud hosting',
    );
    model.update((current) => ({ positions: [...current.positions].reverse() }));
    await settle(fixture);
    model.update((current) => ({ positions: current.positions.slice(1) }));
    await settle(fixture);

    expect(warn.mock.calls.filter(([message]) => String(message).includes('NG0956'))).toEqual([]);
    expect(all(fixture, 'line-row')).toHaveLength(1);
    warn.mockRestore();
  });

  it('states that there are no lines', async () => {
    const { fixture } = setup({ positions: [] });
    await settle(fixture);

    expect(all(fixture, 'line-row')).toHaveLength(0);
    expect(one(fixture.nativeElement, 'no-lines')).not.toBeNull();
  });
});
