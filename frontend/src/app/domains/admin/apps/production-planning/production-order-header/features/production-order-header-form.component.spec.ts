import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type ProductionPlanningProductionOrderHeader } from '@src/src/app/aurora.types';
import { ProductionOrderHeaderFormComponent } from './production-order-header-form.component';

/**
 * `hasChanges` compares the current model against the value loaded via `initial()`.
 * Template is NOT rendered (no `detectChanges`), following
 * `production-order-position-form-embed.component.spec.ts` — only the model/computed signals are
 * exercised, so the lazy transloco scope loader never fires.
 */
describe('ProductionOrderHeaderFormComponent — hasChanges', () => {
  let fixture: ComponentFixture<ProductionOrderHeaderFormComponent>;
  let component: ProductionOrderHeaderFormComponent;

  const initialHeader = {
    id: 'header-1',
    productionCenterId: 'center-1',
    productId: 'product-1',
    estimatedStartDate: '2026-01-01',
    estimatedEndDate: '2026-01-10',
    // raw Postgres timestamptz text, as the server can serve it
    startDate: '2026-01-01 08:00:00+00',
    endDate: '2026-01-05 18:30:00+00',
    totalEstimatedWeight: 1500,
  } as unknown as ProductionPlanningProductionOrderHeader;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        ProductionOrderHeaderFormComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });
    fixture = TestBed.createComponent(ProductionOrderHeaderFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('initial', initialHeader);
  });

  it('is false when nothing changed from the loaded value', () => {
    expect(component.hasChanges()).toBe(false);
  });

  it.each([
    ['productionCenterId', 'center-2'],
    ['productId', 'product-2'],
    ['estimatedStartDate', '2026-02-01'],
    ['estimatedEndDate', '2026-02-10'],
    ['startDate', '2026-01-02T08:00:00.000Z'],
    ['endDate', '2026-01-06T18:30:00.000Z'],
    ['totalEstimatedWeight', 2500],
  ] as const)('is true after %s changes', (field, value) => {
    component.signalForm[field]().value.set(value as never);

    expect(component.hasChanges()).toBe(true);
  });

  it('is false when a date-time field holds the loaded instant in ISO form', () => {
    // the datetime picker writes toISOString(): same instant, different text
    component.signalForm.startDate().value.set('2026-01-01T08:00:00.000Z');
    component.signalForm.endDate().value.set('2026-01-05T18:30:00.000Z');

    expect(component.hasChanges()).toBe(false);
  });

  it('is true when a loaded date-time field is cleared', () => {
    component.signalForm.startDate().value.set(null);

    expect(component.hasChanges()).toBe(true);
  });

  it('is false again once the changed field is reverted to its loaded value', () => {
    component.signalForm.productId().value.set('product-2');
    component.signalForm.productId().value.set(initialHeader.productId);

    expect(component.hasChanges()).toBe(false);
  });

  it('is false when a new `initial` arrives (header refetch) and the model resets to it', () => {
    fixture.componentRef.setInput('initial', {
      ...initialHeader,
      totalEstimatedWeight: 2000,
    });

    expect(component.signalForm.totalEstimatedWeight().value()).toBe(2000);
    expect(component.hasChanges()).toBe(false);
  });
});

/**
 * The production results block: `totalWeight`, `totalProcessedWeight` and `totalDuration` are
 * `readonly: true` in the schema, so they are NOT form fields — the backend writes them and the
 * form only displays them. These tests pin the three things that can silently rot: the unit
 * conversion, the empty marker, and the fact that the block belongs to edit mode alone.
 */
describe('ProductionOrderHeaderFormComponent — production results', () => {
  let fixture: ComponentFixture<ProductionOrderHeaderFormComponent>;

  function setup(
    mode: 'new' | 'edit',
    initial: Partial<ProductionPlanningProductionOrderHeader> | null,
  ) {
    TestBed.configureTestingModule({
      imports: [
        ProductionOrderHeaderFormComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en', 'es'] },
        }),
      ],
    });

    fixture = TestBed.createComponent(ProductionOrderHeaderFormComponent);
    fixture.componentRef.setInput('mode', mode);
    fixture.componentRef.setInput('initial', initial);
    fixture.detectChanges();
  }

  function textOf(testId: string): string | undefined {
    const element: HTMLElement | null = fixture.nativeElement.querySelector(
      `[data-testid="${testId}"]`,
    );
    return element?.textContent?.trim();
  }

  it('converts the two weights from grams to kilograms and the duration to HH:MM:SS', () => {
    // 12500 g = 12,5 Kg · 8250 g = 8,25 Kg · 16330 s = 4h 32m 10s
    setup('edit', { totalWeight: 12500, totalProcessedWeight: 8250, totalDuration: 16330 });

    expect(textOf('total-weight')).toBe('12,5 Kg');
    expect(textOf('total-processed-weight')).toBe('8,25 Kg');
    expect(textOf('total-duration')).toBe('04:32:10');
  });

  it('renders the empty marker instead of a misleading zero when production has not started', () => {
    setup('edit', { totalWeight: null, totalProcessedWeight: null, totalDuration: null });

    expect(textOf('total-weight')).toBe('—');
    expect(textOf('total-processed-weight')).toBe('—');
    expect(textOf('total-duration')).toBe('—');
  });

  it('treats a zero as a real measurement, not as missing data', () => {
    // Deliberate product decision: the marker means "the backend has not written this yet".
    // A campaign that ran and produced nothing is a result an operator needs to read.
    setup('edit', { totalWeight: 0, totalProcessedWeight: 0, totalDuration: 0 });

    expect(textOf('total-weight')).toBe('0 Kg');
    expect(textOf('total-processed-weight')).toBe('0 Kg');
    expect(textOf('total-duration')).toBe('00:00:00');
  });

  it('hides the whole block on create, where the campaign has produced nothing yet', () => {
    setup('new', null);

    expect(textOf('total-weight')).toBeUndefined();
    expect(textOf('total-processed-weight')).toBeUndefined();
    expect(textOf('total-duration')).toBeUndefined();
  });
});
