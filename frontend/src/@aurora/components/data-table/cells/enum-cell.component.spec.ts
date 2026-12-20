/**
 * Regression coverage for T-209: after the table reuses a cell instance for a DIFFERENT row
 * (e.g. after a search or a page change), the enum cell kept showing the PREVIOUS row's label.
 *
 * `injectFlexRenderContext()` (`@tanstack/angular-table`) resolves `FlexRenderComponentProps`, an
 * `InjectionToken` the package re-exports as TYPE-ONLY from its public entry point and never
 * re-exports at all from its runtime bundle (verified in `build/lib/esm2022/index.mjs` /
 * `flex-render.mjs`) — the exact same constraint already documented in
 * `../../../lib/resolve-enum-label.spec.ts`. A real flex-render harness cannot be built from
 * outside the library, so this spec mocks `injectFlexRenderContext` itself to stand in for
 * FlexRenderDirective reusing one EnumCell instance across rows: it mutates the SAME context
 * object's underlying value in place, exactly like `#renderComponent`'s proxy does, and re-runs
 * change detection exactly like `dirtyCheck()`'s `markAsDirty()` does — without recreating the
 * component or touching any Angular signal.
 */
import '@angular/compiler';
import { ChangeDetectorRef, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TranslocoService } from '@jsverse/transloco';
import { of } from 'rxjs';
import { EnumCell } from './enum-cell.component';

const contextState = vi.hoisted(() => ({ value: null as string | null }));

// The facade evaluates `tableFeatures(...)` when it is imported, so the module keeps its real
// exports and only `injectFlexRenderContext` is replaced. `Object.assign`, not a spread: the
// hoisted factory runs before the bundler's `__spreadValues` helper exists.
vi.mock('@tanstack/angular-table', async (importOriginal) =>
  Object.assign({}, await importOriginal<typeof import('@tanstack/angular-table')>(), {
    injectFlexRenderContext: () => ({ getValue: () => contextState.value }),
  }),
);

@Component({
  selector: 'au-enum-cell-test-host',
  imports: [EnumCell],
  template: `
    <au-enum-cell [prefix]="'tools.key-value.Type'" />
  `,
})
class EnumCellTestHost {}

describe('EnumCell — label stays in sync when the row it renders changes', () => {
  const translations: Record<string, string> = {
    'tools.key-value.Type.STRING': 'Texto',
    'tools.key-value.Type.ARRAY_JSON': 'Array (JSON)',
  };

  const fakeTranslator = {
    translate: (key: string) => translations[key] ?? key,
    selectTranslation: () => of('en'),
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [EnumCellTestHost],
      providers: [{ provide: TranslocoService, useValue: fakeTranslator }],
    });
  });

  it('shows the new row value after the cell instance is reused for a different row', () => {
    contextState.value = 'STRING';

    const fixture = TestBed.createComponent(EnumCellTestHost);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent.trim()).toBe('Texto');

    // Simulates FlexRenderDirective reusing this SAME component instance for another row
    // (the `dirtyCheck()` path: the injected context's value changes but the component is
    // never destroyed/recreated) — followed by `markAsDirty()`, which is exactly
    // `ChangeDetectorRef.markForCheck()` on the cell's own injector
    // (`FlexRenderComponentRef.markAsDirty` in the library source).
    contextState.value = 'ARRAY_JSON';
    const enumCellDebugElement = fixture.debugElement.query(By.directive(EnumCell));
    enumCellDebugElement.injector.get(ChangeDetectorRef).markForCheck();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent.trim()).toBe('Array (JSON)');
  });
});
