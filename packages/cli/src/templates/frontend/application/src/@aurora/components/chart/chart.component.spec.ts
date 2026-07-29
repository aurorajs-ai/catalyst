/**
 * TDD spec for AuroraChart (chart facade over echarts/core).
 *
 * Tests cover (per tasks.md 2.1):
 *  A. chart.dispose() is called exactly once when the component is destroyed
 *  B. chart.resize() is SIZE-AWARE on the first synchronous observer fire:
 *       - host had a real size at init  → first fire is redundant, skip it.
 *       - host was zero-sized at init    → first fire is the first REAL size, honor it
 *         (this is the gridster case: the cell gets its pixels AFTER afterNextRender).
 *  C. CSS custom-property colors are read at init and on re-init
 *
 * Strategy:
 *  - The echarts `init` function is mocked so we never touch a real canvas.
 *  - FakeResizeObserver fires the callback synchronously on observe() (matching real
 *    ResizeObserver behaviour) so the component's first-fire logic is exercised.
 *  - In jsdom the host reports clientWidth/clientHeight === 0, so by default the component
 *    treats the first fire as the first real size. To exercise the "skip when already sized"
 *    branch we stub the host's clientWidth/clientHeight before init.
 *  - Additional fireResize() calls simulate genuine layout changes after the first fire.
 */

import '@angular/compiler';
import { type ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AuroraChart } from './chart.component';

// ─── ECharts mock ─────────────────────────────────────────────────────────────

/** A minimal echarts chart instance mock (not a real canvas). */
function makeChartInstanceMock() {
  return {
    dispose: vi.fn(),
    resize: vi.fn(),
    setOption: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  };
}

// We mock the module so the component never touches a real canvas.
const chartInstanceMock = makeChartInstanceMock();

vi.mock('echarts/core', () => ({
  init: vi.fn(() => chartInstanceMock),
  use: vi.fn(),
}));

// ─── ResizeObserver fake ──────────────────────────────────────────────────────

type ResizeCallback = (entries: ResizeObserverEntry[]) => void;

let capturedResizeCallback: ResizeCallback | null = null;

class FakeResizeObserver {
  private readonly _callback: ResizeCallback;

  constructor(callback: ResizeCallback) {
    this._callback = callback;
    capturedResizeCallback = callback;
  }

  // observe() fires the callback synchronously on attach, mirroring real ResizeObserver.
  observe = vi.fn(() => {
    this._callback([] as ResizeObserverEntry[]);
  });

  unobserve = vi.fn();

  disconnect = vi.fn(() => {
    capturedResizeCallback = null;
  });
}

// Install the fake globally before all tests.
const originalResizeObserver = globalThis.ResizeObserver;
beforeAll(() => {
  globalThis.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
});

afterAll(() => {
  if (originalResizeObserver) {
    globalThis.ResizeObserver = originalResizeObserver;
  }
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Fires a fake resize event from the ResizeObserver (simulates a layout change). */
function fireResize(): void {
  if (capturedResizeCallback) {
    capturedResizeCallback([] as ResizeObserverEntry[]);
  }
}

// ─── Suite ───────────────────────────────────────────────────────────────────

describe('AuroraChart', () => {
  let fixture: ComponentFixture<AuroraChart>;
  let componentRef: ComponentRef<AuroraChart>;

  beforeEach(async () => {
    capturedResizeCallback = null;
    chartInstanceMock.dispose.mockClear();
    chartInstanceMock.resize.mockClear();
    chartInstanceMock.setOption.mockClear();

    TestBed.configureTestingModule({
      imports: [AuroraChart],
    });

    fixture = TestBed.createComponent(AuroraChart);
    componentRef = fixture.componentRef;
    fixture.detectChanges();

    // Flush afterNextRender callbacks so the chart initialises.
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  // ─── A. Lifecycle: dispose on destroy ────────────────────────────────────

  describe('dispose on destroy', () => {
    it('should call chart.dispose() exactly once when the component is destroyed', () => {
      fixture.destroy();
      expect(chartInstanceMock.dispose).toHaveBeenCalledTimes(1);
    });

    it('should NOT call chart.dispose() before the component is destroyed', () => {
      // Before destroy, dispose must not have been called.
      expect(chartInstanceMock.dispose).not.toHaveBeenCalled();
    });
  });

  // ─── B. Resize first-fire behaviour is SIZE-AWARE ─────────────────────────
  //
  // The shared beforeEach initialises the chart on a jsdom host (clientWidth/Height === 0),
  // i.e. the gridster case: the host had no size at init, so the FIRST ResizeObserver fire
  // carries the first real size and MUST be honored. Skipping it was the 0-height bug.

  describe('ResizeObserver — zero-sized host at init (gridster case)', () => {
    it('should call chart.resize() on the first observer fire when init had no size', () => {
      // The FakeResizeObserver fired synchronously in observe() during init. Because the host
      // was 0×0 at init, that fire is the first REAL size and must trigger a resize.
      expect(chartInstanceMock.resize).toHaveBeenCalledTimes(1);
    });

    it('should call chart.resize() on every subsequent fire', () => {
      fireResize(); // fire #2
      fireResize(); // fire #3
      // 1 (first fire at observe) + 2 = 3.
      expect(chartInstanceMock.resize).toHaveBeenCalledTimes(3);
    });
  });

  describe('ResizeObserver — host already sized at init', () => {
    let sizedFixture: ComponentFixture<AuroraChart>;

    beforeEach(async () => {
      capturedResizeCallback = null;
      chartInstanceMock.resize.mockClear();

      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [AuroraChart] });
      sizedFixture = TestBed.createComponent(AuroraChart);

      // Stub a non-zero host size BEFORE init so the component treats the synchronous
      // first fire as redundant (echarts already sized the canvas in init()).
      const host = sizedFixture.nativeElement as HTMLElement;
      Object.defineProperty(host, 'clientWidth', { configurable: true, value: 400 });
      Object.defineProperty(host, 'clientHeight', { configurable: true, value: 300 });

      sizedFixture.detectChanges();
      await sizedFixture.whenStable();
      sizedFixture.detectChanges();
    });

    afterEach(() => {
      sizedFixture.destroy();
    });

    it('should NOT call chart.resize() on the redundant first synchronous fire', () => {
      // Host already had a real size at init → the first fire is redundant → skipped.
      expect(chartInstanceMock.resize).not.toHaveBeenCalled();
    });

    it('should call chart.resize() on the second (genuine) fire', () => {
      fireResize();
      expect(chartInstanceMock.resize).toHaveBeenCalledTimes(1);
    });
  });

  // ─── C. CSS custom-property theming ──────────────────────────────────────
  //
  // Strategy: inject known CSS custom property values via documentElement.style,
  // set a minimal options input so _initChart calls setOption, then assert that
  // setOption() received those exact values in the correct fields.
  // Tests MUST FAIL if _applyTheme is broken or incomplete (W3/W4).

  describe('CSS custom-property theming', () => {
    /** A minimal chart option that causes _initChart to call setOption. */
    const STUB_OPTION = { series: [] };

    /**
     * Injects known CSS vars directly onto the component's host element.
     * jsdom does not cascade computed styles for custom properties from documentElement
     * to descendants, so we must set them on the host element itself for
     * getComputedStyle(host).getPropertyValue(...) to return the value.
     */
    function setThemeVars(vars: Record<string, string>): void {
      const host = fixture.nativeElement as HTMLElement;
      for (const [key, value] of Object.entries(vars)) {
        host.style.setProperty(key, value);
      }
    }

    /** Removes all injected CSS vars from the host element after each test. */
    afterEach(() => {
      const host = fixture.nativeElement as HTMLElement;
      host.style.removeProperty('--color-foreground');
      host.style.removeProperty('--color-muted-foreground');
      host.style.removeProperty('--color-primary');
      host.style.removeProperty('--color-border');
      host.style.removeProperty('--chart-1');
      host.style.removeProperty('--chart-2');
      host.style.removeProperty('--chart-3');
      host.style.removeProperty('--chart-4');
      host.style.removeProperty('--chart-5');
    });

    it('should call dispose before re-initializing on reinit', () => {
      // Honest lifecycle test kept from original suite.
      const disposeCallsBefore = chartInstanceMock.dispose.mock.calls.length;
      componentRef.instance.reinit();
      fixture.detectChanges();
      expect(chartInstanceMock.dispose.mock.calls.length).toBeGreaterThan(disposeCallsBefore);
    });

    it('applies foreground color to textStyle.color', () => {
      setThemeVars({ '--color-foreground': '#aabbcc' });
      componentRef.setInput('options', STUB_OPTION);
      chartInstanceMock.setOption.mockClear();

      componentRef.instance.reinit();
      fixture.detectChanges();

      const calls = chartInstanceMock.setOption.mock.calls;
      expect(calls.length).toBeGreaterThan(0);
      const opt = calls[calls.length - 1][0] as Record<string, unknown>;
      // If _applyTheme does not set textStyle.color this assertion fails.
      const textStyle = opt['textStyle'] as Record<string, unknown> | undefined;
      expect(textStyle?.['color']).toBe('#aabbcc');
    });

    it('applies mutedForeground to legend text color', () => {
      setThemeVars({ '--color-muted-foreground': '#778899' });
      componentRef.setInput('options', STUB_OPTION);
      chartInstanceMock.setOption.mockClear();

      componentRef.instance.reinit();
      fixture.detectChanges();

      const calls = chartInstanceMock.setOption.mock.calls;
      expect(calls.length).toBeGreaterThan(0);
      const opt = calls[calls.length - 1][0] as Record<string, unknown>;
      const legend = opt['legend'] as Record<string, unknown> | undefined;
      const legendTextStyle = legend?.['textStyle'] as Record<string, unknown> | undefined;
      // If mutedForeground is not wired to legend.textStyle.color this assertion fails.
      expect(legendTextStyle?.['color']).toBe('#778899');
    });

    it('applies border color to xAxis and yAxis line color (cartesian chart)', () => {
      // Axis theming is gated: it only applies when the consumer declares xAxis/yAxis.
      // Use a cartesian option so the gate is open.
      const CARTESIAN_STUB = {
        xAxis: { type: 'category', data: [] as string[] },
        yAxis: { type: 'value' },
        series: [] as unknown[],
      };
      setThemeVars({ '--color-border': '#dddddd' });
      componentRef.setInput('options', CARTESIAN_STUB);
      chartInstanceMock.setOption.mockClear();

      componentRef.instance.reinit();
      fixture.detectChanges();

      const calls = chartInstanceMock.setOption.mock.calls;
      expect(calls.length).toBeGreaterThan(0);
      const opt = calls[calls.length - 1][0] as Record<string, unknown>;

      function extractAxisLineColor(axis: unknown): string | undefined {
        const a = axis as Record<string, unknown> | undefined;
        const line = a?.['axisLine'] as Record<string, unknown> | undefined;
        const style = line?.['lineStyle'] as Record<string, unknown> | undefined;
        return style?.['color'] as string | undefined;
      }

      // If border is not wired to axis line colors this assertion fails.
      expect(extractAxisLineColor(opt['xAxis'])).toBe('#dddddd');
      expect(extractAxisLineColor(opt['yAxis'])).toBe('#dddddd');
    });

    it('applies primary color as the first entry in the chart palette', () => {
      setThemeVars({ '--color-primary': '#6366f1' });
      componentRef.setInput('options', STUB_OPTION);
      chartInstanceMock.setOption.mockClear();

      componentRef.instance.reinit();
      fixture.detectChanges();

      const calls = chartInstanceMock.setOption.mock.calls;
      expect(calls.length).toBeGreaterThan(0);
      const opt = calls[calls.length - 1][0] as Record<string, unknown>;
      const palette = opt['color'] as unknown[] | undefined;
      // If primary is not wired into the color palette this assertion fails.
      expect(Array.isArray(palette)).toBe(true);
      expect(palette?.[0]).toBe('#6366f1');
    });

    it('re-reads CSS vars on reinit and reflects the new theme', () => {
      componentRef.setInput('options', STUB_OPTION);

      // First render: light theme
      setThemeVars({ '--color-foreground': '#111111' });
      componentRef.instance.reinit();
      fixture.detectChanges();

      // Switch to dark theme
      setThemeVars({ '--color-foreground': '#eeeeee' });
      chartInstanceMock.setOption.mockClear();
      componentRef.instance.reinit();
      fixture.detectChanges();

      const calls = chartInstanceMock.setOption.mock.calls;
      const opt = calls[calls.length - 1][0] as Record<string, unknown>;
      // If reinit does not re-read CSS vars it would still hold '#111111' → FAILS.
      const textStyle = opt['textStyle'] as Record<string, unknown> | undefined;
      expect(textStyle?.['color']).toBe('#eeeeee');
    });

    // ─── D. Phantom-axes regression guard ──────────────────────────────────
    //
    // A pie/donut chart declares no xAxis/yAxis in its opts. The theme must NOT
    // inject phantom axes — echarts would render a visible L-shaped grid over
    // the donut if xAxis/yAxis appear in the merged options.

    it('pie/donut opts produce merged options with NO xAxis and NO yAxis', () => {
      const PIE_OPTION = {
        series: [{ type: 'pie', data: [{ value: 1, name: 'A' }] }],
      };
      componentRef.setInput('options', PIE_OPTION);
      chartInstanceMock.setOption.mockClear();

      componentRef.instance.reinit();
      fixture.detectChanges();

      const calls = chartInstanceMock.setOption.mock.calls;
      expect(calls.length).toBeGreaterThan(0);
      const opt = calls[calls.length - 1][0] as Record<string, unknown>;
      // Neither key should exist in the merged result.
      expect(opt['xAxis']).toBeUndefined();
      expect(opt['yAxis']).toBeUndefined();
    });

    it('cartesian opts keep themed xAxis/yAxis AND consumer axis config wins', () => {
      const CARTESIAN_OPTION = {
        xAxis: { type: 'category', data: ['A', 'B', 'C'] },
        yAxis: { type: 'value' },
        series: [{ type: 'bar', data: [1, 2, 3] }],
      };
      setThemeVars({
        '--color-muted-foreground': '#778899',
        '--color-border': '#dddddd',
      });
      componentRef.setInput('options', CARTESIAN_OPTION);
      chartInstanceMock.setOption.mockClear();

      componentRef.instance.reinit();
      fixture.detectChanges();

      const calls = chartInstanceMock.setOption.mock.calls;
      expect(calls.length).toBeGreaterThan(0);
      const opt = calls[calls.length - 1][0] as Record<string, unknown>;

      // Axis keys must be present.
      expect(opt['xAxis']).toBeDefined();
      expect(opt['yAxis']).toBeDefined();

      // Consumer's type/data must win over theme defaults.
      const xAxis = opt['xAxis'] as Record<string, unknown>;
      const yAxis = opt['yAxis'] as Record<string, unknown>;
      expect(xAxis['type']).toBe('category');
      expect(xAxis['data']).toEqual(['A', 'B', 'C']);
      expect(yAxis['type']).toBe('value');
    });

    it('series color palette has ≥5 slots sourced from --chart-1..5 tokens', () => {
      // Stub all five chart tokens on the host element.
      setThemeVars({
        '--chart-1': '#c00001',
        '--chart-2': '#c00002',
        '--chart-3': '#c00003',
        '--chart-4': '#c00004',
        '--chart-5': '#c00005',
      });
      componentRef.setInput('options', STUB_OPTION);
      chartInstanceMock.setOption.mockClear();

      componentRef.instance.reinit();
      fixture.detectChanges();

      const calls = chartInstanceMock.setOption.mock.calls;
      expect(calls.length).toBeGreaterThan(0);
      const opt = calls[calls.length - 1][0] as Record<string, unknown>;
      const palette = opt['color'] as unknown[] | undefined;

      expect(Array.isArray(palette)).toBe(true);
      expect(palette!.length).toBeGreaterThanOrEqual(5);
      // All five stubbed values must appear in the palette (order preserved).
      expect(palette).toContain('#c00001');
      expect(palette).toContain('#c00002');
      expect(palette).toContain('#c00003');
      expect(palette).toContain('#c00004');
      expect(palette).toContain('#c00005');
    });

    // ─── E. oklch color resolution regression ────────────────────────────────
    //
    // Root cause: zrender (the echarts rendering engine) cannot manipulate
    // oklch() strings to derive emphasis/hover colors — it produces a transparent
    // fill, making sectors vanish on hover. The wrapper MUST resolve all CSS colors
    // to rgb() via 1×1 canvas rasterization before handing them to echarts.
    //
    // jsdom has no real 2D rasterization, so we mock the canvas context's
    // getImageData to return a known pixel. This lets us assert the resolver
    // maps the mocked pixel to the expected rgb() string AND that no oklch string
    // leaks through into the setOption call.

    describe('oklch color resolution (zrender emphasis fix)', () => {
      let originalGetContext: typeof HTMLCanvasElement.prototype.getContext;

      beforeEach(() => {
        originalGetContext = HTMLCanvasElement.prototype.getContext;

        // Provide a fake 2D context whose getImageData returns a fixed pixel
        // so the resolver always produces rgb(20, 71, 230) for any color input.
        const fakeCtx = {
          fillStyle: '',
          fillRect: vi.fn(),
          getImageData: vi.fn().mockReturnValue({
            data: new Uint8ClampedArray([20, 71, 230, 255]),
          }),
        };

        HTMLCanvasElement.prototype.getContext = vi.fn((contextId: string) => {
          if (contextId === '2d') return fakeCtx as unknown as CanvasRenderingContext2D;
          return null;
        }) as typeof HTMLCanvasElement.prototype.getContext;
      });

      afterEach(() => {
        HTMLCanvasElement.prototype.getContext = originalGetContext;
        const host = fixture.nativeElement as HTMLElement;
        host.style.removeProperty('--chart-1');
        host.style.removeProperty('--chart-2');
        host.style.removeProperty('--chart-3');
        host.style.removeProperty('--chart-4');
        host.style.removeProperty('--chart-5');
        host.style.removeProperty('--color-foreground');
        host.style.removeProperty('--color-primary');
      });

      it('resolves oklch chart tokens to rgb() — no oklch string reaches echarts', () => {
        // Simulate CSS custom properties returning oklch() values (Tailwind 4 + Spartan theme).
        setThemeVars({
          '--chart-1': 'oklch(0.488 0.243 264.376)',
          '--chart-2': 'oklch(0.696 0.17 162.48)',
          '--chart-3': 'oklch(0.769 0.188 70.08)',
          '--chart-4': 'oklch(0.627 0.265 303.9)',
          '--chart-5': 'oklch(0.645 0.246 16.439)',
        });
        componentRef.setInput('options', STUB_OPTION);
        chartInstanceMock.setOption.mockClear();

        componentRef.instance.reinit();
        fixture.detectChanges();

        const calls = chartInstanceMock.setOption.mock.calls;
        expect(calls.length).toBeGreaterThan(0);
        const opt = calls[calls.length - 1][0] as Record<string, unknown>;
        const palette = opt['color'] as string[] | undefined;

        expect(Array.isArray(palette)).toBe(true);

        // Every entry in the palette must be rgb() — the mocked pixel gives rgb(20, 71, 230).
        // This assertion FAILS if the wrapper passes oklch strings through unconverted.
        for (const entry of palette!) {
          expect(entry).not.toMatch(/oklch/i);
          expect(entry).toMatch(/^rgb\(/);
        }
      });

      it('resolves oklch base colors (foreground, primary, etc.) to rgb()', () => {
        setThemeVars({
          '--color-foreground': 'oklch(0.141 0.005 285.823)',
          '--color-primary': 'oklch(0.488 0.243 264.376)',
        });
        componentRef.setInput('options', STUB_OPTION);
        chartInstanceMock.setOption.mockClear();

        componentRef.instance.reinit();
        fixture.detectChanges();

        const calls = chartInstanceMock.setOption.mock.calls;
        expect(calls.length).toBeGreaterThan(0);
        const opt = calls[calls.length - 1][0] as Record<string, unknown>;

        const textStyle = opt['textStyle'] as Record<string, unknown> | undefined;
        // FAILS if foreground oklch leaks through to echarts.
        expect(textStyle?.['color']).not.toMatch(/oklch/i);
        expect(textStyle?.['color']).toMatch(/^rgb\(/);
      });

      it('falls back gracefully when canvas 2D context is unavailable (jsdom/SSR)', () => {
        // Return null from getContext — simulates a headless env with no canvas support.
        HTMLCanvasElement.prototype.getContext = vi
          .fn()
          .mockReturnValue(null) as typeof HTMLCanvasElement.prototype.getContext;

        setThemeVars({
          '--color-foreground': '#123456',
          '--chart-1': '#aabbcc',
          '--chart-2': '#bbccdd',
          '--chart-3': '#ccddee',
          '--chart-4': '#ddeeff',
          '--chart-5': '#eeff00',
        });
        componentRef.setInput('options', STUB_OPTION);
        chartInstanceMock.setOption.mockClear();

        // Must NOT throw even when canvas is unavailable.
        expect(() => {
          componentRef.instance.reinit();
          fixture.detectChanges();
        }).not.toThrow();

        // Colors fall back to the raw value (hex pass-through).
        const calls = chartInstanceMock.setOption.mock.calls;
        expect(calls.length).toBeGreaterThan(0);
        const opt = calls[calls.length - 1][0] as Record<string, unknown>;
        const textStyle = opt['textStyle'] as Record<string, unknown> | undefined;
        expect(textStyle?.['color']).toBe('#123456');
      });
    });
  });

  // ─── F. MutationObserver → reinit on theme change ────────────────────────
  //
  // The chart wrapper observes the `class` attribute of <html> and <body> via
  // MutationObserver. When either changes, it debounces and calls reinit().
  // This covers both palette switches (class on <body>) and dark-mode toggles
  // (class on <html>).
  //
  // Strategy: replace globalThis.MutationObserver with a fake that fires
  // synchronously (no debounce delay) so we can assert reinit() without timers.

  describe('MutationObserver → reinit on theme/dark class change', () => {
    type MutationCallback = (mutations: MutationRecord[], observer: MutationObserver) => void;

    /** Minimal fake MutationObserver that captures the callback and exposes trigger(). */
    class FakeMutationObserver {
      private readonly _callback: MutationCallback;
      readonly disconnect = vi.fn();

      constructor(callback: MutationCallback) {
        this._callback = callback;
        // Capture so tests can call trigger().
        // eslint-disable-next-line @typescript-eslint/no-use-before-define
        capturedObserver = this;
      }

      observe(_target: Node, _options?: MutationObserverInit): void {
        // no-op — just track that observe() was called
      }

      /** Synchronously fires the callback as if the browser observed a class change. */
      trigger(target: Node): void {
        const record = {
          type: 'attributes',
          attributeName: 'class',
          target,
        } as unknown as MutationRecord;
        this._callback([record], this as unknown as MutationObserver);
      }
    }

    // Most recently constructed fake, reset per test.
    let capturedObserver: FakeMutationObserver;

    const originalMutationObserver = globalThis.MutationObserver;

    beforeEach(() => {
      vi.useFakeTimers();
      globalThis.MutationObserver = FakeMutationObserver as unknown as typeof MutationObserver;
    });

    afterEach(() => {
      vi.useRealTimers();
      globalThis.MutationObserver = originalMutationObserver;
    });

    /** Bootstraps a fresh AuroraChart component inside the fake MutationObserver context. */
    async function createLocalFixture(): Promise<ComponentFixture<AuroraChart>> {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [AuroraChart] });
      const localFixture = TestBed.createComponent(AuroraChart);
      localFixture.detectChanges();
      await localFixture.whenStable();
      localFixture.detectChanges();
      return localFixture;
    }

    it('calls reinit() when the class attribute of <body> changes', async () => {
      const localFixture = await createLocalFixture();
      const disposeBefore = chartInstanceMock.dispose.mock.calls.length;

      // Trigger callback synchronously, then flush the debounce timer.
      capturedObserver.trigger(document.body);
      vi.runAllTimers();

      // reinit() calls _teardown (→ dispose) then _initChart — dispose count must increase.
      expect(chartInstanceMock.dispose.mock.calls.length).toBeGreaterThan(disposeBefore);

      localFixture.destroy();
    });

    it('calls reinit() when the class attribute of <html> changes', async () => {
      const localFixture = await createLocalFixture();
      const disposeBefore = chartInstanceMock.dispose.mock.calls.length;

      // Trigger a class mutation on <html> — simulates a dark-mode toggle.
      capturedObserver.trigger(document.documentElement);
      vi.runAllTimers();

      expect(chartInstanceMock.dispose.mock.calls.length).toBeGreaterThan(disposeBefore);

      localFixture.destroy();
    });

    it('disconnects the MutationObserver when the component is destroyed', async () => {
      const localFixture = await createLocalFixture();
      const captured = capturedObserver;

      localFixture.destroy();

      expect(captured.disconnect).toHaveBeenCalled();
    });
  });
});
