import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type ProductionPlanningProductionOrderHeader } from '@src/src/app/aurora.types';
import { ProductionOrderHeaderFormComponent } from './production-order-header-form.component';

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
