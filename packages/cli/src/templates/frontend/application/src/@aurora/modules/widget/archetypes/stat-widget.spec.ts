/**
 * Tests for the Stat archetype (task 2.1).
 *
 * Coverage:
 *   A. formatStatValue — compact format
 *   B. formatStatValue — number format (es-ES locale)
 *   C. defineStatWidget — factory output shape
 *   D. defineStatWidget — type-level compile check (comment-asserted)
 *   E. Refresh re-runs the data source
 *   F. Value-only rendering (no delta/sparkline sections)
 *   G. Value + delta + sparkline rendering (all sections present)
 *   H. isRefreshable returns true for StatWidgetComponent
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import { isRefreshable } from '../refreshable-widget';
import type { WidgetDataSource } from '../widget-data-source';
import { defineStatWidget } from './stat-widget';
import { formatStatValue, StatWidgetComponent } from './stat-widget.component';

// ── A. formatStatValue — compact ────────────────────────────────────────────

describe('formatStatValue — compact format', () => {
  it('formats 24800 as 24.8K', () => {
    expect(formatStatValue(24_800, 'compact')).toBe('24.8K');
  });

  it('formats 1500000 as 1.5M', () => {
    expect(formatStatValue(1_500_000, 'compact')).toBe('1.5M');
  });

  it('formats sub-1000 values as plain string', () => {
    expect(formatStatValue(999, 'compact')).toBe('999');
  });

  it('formats negative millions correctly (W6a)', () => {
    // Without the fix: (-1_500_000 >= 1_000_000) is false → falls to String(-1500000)
    // With the fix: abs = 1_500_000 → '-1.5M'
    expect(formatStatValue(-1_500_000, 'compact')).toBe('-1.5M');
  });

  it('formats negative thousands correctly (W6a)', () => {
    expect(formatStatValue(-24_800, 'compact')).toBe('-24.8K');
  });

  it('returns "—" for NaN (W6a)', () => {
    // Without the fix NaN falls through to String(NaN) = 'NaN' → FAILS.
    expect(formatStatValue(Number.NaN, 'compact')).toBe('—');
  });

  it('returns "—" for Infinity (W6a)', () => {
    expect(formatStatValue(Infinity, 'compact')).toBe('—');
  });
});

// ── B. formatStatValue — number format (es-ES) ───────────────────────────────

describe('formatStatValue — number format', () => {
  it('formats 1234567 with es-ES dots as thousands separator', () => {
    const result = formatStatValue(1_234_567, 'number');
    // es-ES uses non-breaking space or dot depending on environment;
    // the number contains the digits 1, 234, 567 grouped.
    expect(result).toContain('1');
    expect(result).toContain('234');
    expect(result).toContain('567');
    // Should NOT be plain "1234567" (no formatting)
    expect(result).not.toBe('1234567');
  });
});

// ── C. defineStatWidget — factory output shape ───────────────────────────────

describe('defineStatWidget — factory output shape', () => {
  it('returns an AuroraWidgetDef with correct id and inputs.source', () => {
    const source: WidgetDataSource<number> = {
      kind: 'observable',
      connect: () => of(42),
    };

    const def = defineStatWidget({
      id: 'test.stat',
      translation: 'test.stat.title',
      iconUrl: 'https://example.com/icon.svg',
      source,
    });

    expect(def.id).toBe('test.stat');
    expect(def.translation).toBe('test.stat.title');
    expect(def.inputs?.['source']).toBe(source);
    expect(def.inputs?.['format']).toBe('number');
    // The icon is surfaced as a tile-level background watermark (opt-in per archetype):
    // defineStatWidget mirrors iconUrl into watermarkIconUrl so the dashboard tile paints it.
    expect(def.watermarkIconUrl).toBe('https://example.com/icon.svg');
    expect(def.span).toBeDefined();
    expect(def.span.defaultCols).toBe(2);
    expect(def.span.defaultRows).toBe(2);
    expect(typeof def.component).toBe('function');
  });

  it('component thunk lazily resolves to StatWidgetComponent', async () => {
    const source: WidgetDataSource<number> = { kind: 'observable', connect: () => of(0) };
    const def = defineStatWidget({
      id: 'test.stat.resolve',
      translation: 'test.stat.resolve.title',
      iconUrl: 'https://example.com/icon.svg',
      source,
    });

    const resolved = await def.component();
    expect(resolved).toBe(StatWidgetComponent);
  });

  it('preserves custom span when provided', () => {
    const source: WidgetDataSource<number> = { kind: 'observable', connect: () => of(0) };
    const def = defineStatWidget({
      id: 'test.stat2',
      translation: 'test.stat2.title',
      iconUrl: 'https://example.com/icon.svg',
      source,
      span: { minCols: 1, maxCols: 2, minRows: 1, maxRows: 2, defaultCols: 1, defaultRows: 1 },
    });
    expect(def.span.defaultCols).toBe(1);
  });

  it('sets format in inputs when provided', () => {
    const source: WidgetDataSource<number> = { kind: 'observable', connect: () => of(0) };
    const def = defineStatWidget({
      id: 'test.stat3',
      translation: 'test.stat3.title',
      iconUrl: 'https://example.com/icon.svg',
      source,
      format: 'compact',
    });
    expect(def.inputs?.['format']).toBe('compact');
  });

  // D. Type-level check: missing `source` must be a compile error.
  // This cannot be tested at runtime — it is a compile-time guarantee enforced by TypeScript.
  // The call below would produce TS2345 if uncommented — `source` is required:
  //   defineStatWidget({ id: 'x', translation: 'x', iconUrl: 'x' })
});

// ── E. Refresh re-runs the data source ───────────────────────────────────────

describe('StatWidgetComponent — refresh re-runs source', () => {
  it('calls runWidgetDataSource twice (once on init, once on refresh)', () => {
    const subject = new Subject<number>();
    const connectSpy = vi.fn(() => subject.asObservable());
    const source: WidgetDataSource<number> = {
      kind: 'observable',
      connect: connectSpy,
    };

    TestBed.configureTestingModule({
      imports: [StatWidgetComponent],
    });

    const fixture = TestBed.createComponent(StatWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
    });
    fixture.detectChanges(); // triggers ngOnInit

    expect(connectSpy).toHaveBeenCalledTimes(1);

    (fixture.componentInstance as StatWidgetComponent).refresh();
    expect(connectSpy).toHaveBeenCalledTimes(2);
  });
});

// ── F. Value-only rendering ───────────────────────────────────────────────────

describe('StatWidgetComponent — value-only rendering', () => {
  it('renders no delta section and no sparkline section when omitted', () => {
    const source: WidgetDataSource<number> = { kind: 'observable', connect: () => of(100) };

    TestBed.configureTestingModule({
      imports: [StatWidgetComponent],
    });

    const fixture = TestBed.createComponent(StatWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="delta"]')).toBeNull();
    expect(el.querySelector('[data-testid="sparkline"]')).toBeNull();
  });
});

// ── G. Value + delta + sparkline rendering ────────────────────────────────────

describe('StatWidgetComponent — value + delta + sparkline rendering', () => {
  it('renders delta and sparkline sections when both sources are provided', () => {
    const source: WidgetDataSource<number> = { kind: 'observable', connect: () => of(100) };
    const deltaSource: WidgetDataSource<number> = { kind: 'observable', connect: () => of(5) };
    const sparklineSource: WidgetDataSource<number[]> = {
      kind: 'observable',
      connect: () => of([1, 2, 3]),
    };

    TestBed.configureTestingModule({
      imports: [StatWidgetComponent],
    });

    const fixture = TestBed.createComponent(StatWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
      fixture.componentRef.setInput('delta', deltaSource);
      fixture.componentRef.setInput('sparkline', sparklineSource);
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="delta"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="sparkline"]')).not.toBeNull();
  });
});

// ── H. isRefreshable ──────────────────────────────────────────────────────────

describe('StatWidgetComponent — isRefreshable', () => {
  it('returns true for a StatWidgetComponent instance', () => {
    const source: WidgetDataSource<number> = { kind: 'observable', connect: () => of(0) };

    TestBed.configureTestingModule({
      imports: [StatWidgetComponent],
    });

    const fixture = TestBed.createComponent(StatWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
    });

    expect(isRefreshable(fixture.componentInstance)).toBe(true);
  });
});

// ── I. Error state rendered ───────────────────────────────────────────────────

describe('StatWidgetComponent — error state rendered', () => {
  it('renders [data-testid="error-state"] when the source errors', () => {
    const source: WidgetDataSource<number> = {
      kind: 'observable',
      connect: () => throwError(() => new Error('boom')),
    };

    TestBed.configureTestingModule({ imports: [StatWidgetComponent] });

    const fixture = TestBed.createComponent(StatWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    // If the template has no error branch, the element would be absent → FAILS.
    expect(el.querySelector('[data-testid="error-state"]')).not.toBeNull();
    // Loading skeleton must not be visible.
    expect(el.querySelector('.animate-pulse')).toBeNull();
  });
});

// ── J. Loading skeleton rendered ──────────────────────────────────────────────

describe('StatWidgetComponent — loading skeleton rendered', () => {
  it('renders the loading skeleton while the source has not emitted', () => {
    const subject = new Subject<number>();
    const source: WidgetDataSource<number> = {
      kind: 'observable',
      connect: () => subject.asObservable(),
    };

    TestBed.configureTestingModule({ imports: [StatWidgetComponent] });

    const fixture = TestBed.createComponent(StatWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    // If loading skeleton is not rendered while pending, this would be null → FAILS.
    expect(el.querySelector('.animate-pulse')).not.toBeNull();
    // Error state must not be visible during loading.
    expect(el.querySelector('[data-testid="error-state"]')).toBeNull();
  });
});

// ── K. Unsubscribe on refresh — primary source (_state) ──────────────────────

describe('StatWidgetComponent — unsubscribe on refresh (primary source)', () => {
  it('tears down the previous _state subscription on refresh (unsubscribe-on-refresh)', () => {
    const subjects: Subject<number>[] = [];
    const connect = vi.fn(() => {
      const s = new Subject<number>();
      subjects.push(s);
      return s.asObservable();
    });
    const source: WidgetDataSource<number> = { kind: 'observable', connect };

    TestBed.configureTestingModule({ imports: [StatWidgetComponent] });
    const fixture = TestBed.createComponent(StatWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
    });
    fixture.detectChanges(); // first run subscribes to subjects[0]

    expect(subjects[0].observed).toBe(true);

    (fixture.componentInstance as StatWidgetComponent).refresh(); // should unsubscribe subjects[0], subscribe subjects[1]

    // BITE: if `this._state()?.unsubscribe()` is removed from _run(), subjects[0] stays observed.
    expect(subjects[0].observed).toBe(false);
    expect(subjects[1].observed).toBe(true);
  });
});

// ── L. Unsubscribe on refresh — delta and sparkline sub-sources ───────────────

describe('StatWidgetComponent — unsubscribe on refresh (delta and sparkline sub-sources)', () => {
  it('tears down the previous _deltaState and _sparklineState subscriptions on refresh', () => {
    const deltaSubjects: Subject<number>[] = [];
    const sparklineSubjects: Subject<number[]>[] = [];

    const connectDelta = vi.fn(() => {
      const s = new Subject<number>();
      deltaSubjects.push(s);
      return s.asObservable();
    });
    const connectSparkline = vi.fn(() => {
      const s = new Subject<number[]>();
      sparklineSubjects.push(s);
      return s.asObservable();
    });

    const source: WidgetDataSource<number> = {
      kind: 'observable',
      connect: () => new Subject<number>().asObservable(),
    };
    const deltaSource: WidgetDataSource<number> = { kind: 'observable', connect: connectDelta };
    const sparklineSource: WidgetDataSource<number[]> = {
      kind: 'observable',
      connect: connectSparkline,
    };

    TestBed.configureTestingModule({ imports: [StatWidgetComponent] });
    const fixture = TestBed.createComponent(StatWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
      fixture.componentRef.setInput('delta', deltaSource);
      fixture.componentRef.setInput('sparkline', sparklineSource);
    });
    fixture.detectChanges(); // first run subscribes to deltaSubjects[0] and sparklineSubjects[0]

    expect(deltaSubjects[0].observed).toBe(true);
    expect(sparklineSubjects[0].observed).toBe(true);

    (fixture.componentInstance as StatWidgetComponent).refresh(); // should unsubscribe delta[0]/sparkline[0], subscribe delta[1]/sparkline[1]

    // BITE: if `this._deltaState()?.unsubscribe()` is removed, deltaSubjects[0] stays observed.
    expect(deltaSubjects[0].observed).toBe(false);
    expect(deltaSubjects[1].observed).toBe(true);

    // BITE: if `this._sparklineState()?.unsubscribe()` is removed, sparklineSubjects[0] stays observed.
    expect(sparklineSubjects[0].observed).toBe(false);
    expect(sparklineSubjects[1].observed).toBe(true);
  });
});
