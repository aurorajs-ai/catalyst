import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { ProductionResultsComponent } from './production-results.component';

/**
 * The production results block: `totalWeight`, `totalProcessedWeight` and `totalDuration` are
 * `readonly: true` in the schema, so they are NOT form fields — the backend writes them and the
 * form only displays them. Shared across `production-order-position` (standalone + embed forms)
 * and `production-order-header` — moved here (from `production-order-position/features/`) once a
 * second aggregate started consuming it, and parameterized with `translationKeyPrefix` so each
 * caller supplies its own i18n namespace. These tests pin the four things that can silently rot:
 * the unit conversion (lowercase `kg`, the module's established casing), the empty marker, the
 * fact that the block belongs to edit mode alone, and the prefix-driven translation keys.
 */
describe('ProductionResultsComponent', () => {
  let fixture: ComponentFixture<ProductionResultsComponent>;

  function setup(
    mode: 'new' | 'edit',
    values: {
      translationKeyPrefix?: string;
      totalWeight?: number | null;
      totalProcessedWeight?: number | null;
      totalDuration?: number | null;
    } | null,
  ) {
    TestBed.configureTestingModule({
      imports: [
        ProductionResultsComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en', 'es'] },
        }),
      ],
    });

    fixture = TestBed.createComponent(ProductionResultsComponent);
    fixture.componentRef.setInput('mode', mode);
    fixture.componentRef.setInput(
      'translationKeyPrefix',
      values?.translationKeyPrefix ?? 'production-planning.production-order-position',
    );
    fixture.componentRef.setInput('totalWeight', values?.totalWeight ?? null);
    fixture.componentRef.setInput('totalProcessedWeight', values?.totalProcessedWeight ?? null);
    fixture.componentRef.setInput('totalDuration', values?.totalDuration ?? null);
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
    // Deliberate product decision: the marker means "the backend has not written this yet". A
    // batch that ran and produced nothing is a result an operator needs to read.
    setup('edit', { totalWeight: 0, totalProcessedWeight: 0, totalDuration: 0 });

    expect(textOf('total-weight')).toBe('0 Kg');
    expect(textOf('total-processed-weight')).toBe('0 Kg');
    expect(textOf('total-duration')).toBe('00:00:00');
  });

  it('hides the whole block in create mode, where the aggregate has produced nothing yet', () => {
    setup('new', null);

    expect(textOf('total-weight')).toBeUndefined();
    expect(textOf('total-processed-weight')).toBeUndefined();
    expect(textOf('total-duration')).toBeUndefined();
  });

  it('builds the i18n keys from the caller-supplied translationKeyPrefix', () => {
    // No translations are loaded (empty langs), so Transloco falls back to rendering the key
    // itself — asserting on that fallback text pins which prefix was actually used.
    setup('edit', {
      translationKeyPrefix: 'production-planning.production-order-header',
      totalWeight: 1000,
    });

    const label = fixture.nativeElement.querySelector('[data-testid="total-weight"]')
      ?.parentElement as HTMLElement;
    expect(label.textContent).toContain('production-planning.production-order-header.TotalWeight');
  });
});
