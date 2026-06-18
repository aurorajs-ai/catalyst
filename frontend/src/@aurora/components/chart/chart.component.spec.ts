/**
 * TDD spec for AuroraChart (chart facade over echarts/core).
 *
 * Tests cover (per tasks.md 2.1):
 *  A. chart.dispose() is called exactly once when the component is destroyed
 *  B. chart.resize() fires on host resize but SKIPS the first synchronous observer fire
 *  C. CSS custom-property colors are read at init and on re-init
 *
 * Strategy:
 *  - The echarts `init` function is mocked so we never touch a real canvas.
 *  - FakeResizeObserver fires the callback synchronously on observe() (matching real
 *    ResizeObserver behaviour) so the component's "skip first fire" logic is exercised.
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

  // ─── B. Resize skips first synchronous fire ───────────────────────────────

  describe('ResizeObserver — skips first fire', () => {
    it('should NOT call chart.resize() on the first synchronous observer fire (at observe() call)', () => {
      // The FakeResizeObserver fires synchronously in observe().
      // The component must skip that fire — so resize count is still 0 after init.
      expect(chartInstanceMock.resize).not.toHaveBeenCalled();
    });

    it('should call chart.resize() on the second (genuine) observer fire', () => {
      // First fire was already consumed by observe() during init; this is fire #2.
      fireResize();
      expect(chartInstanceMock.resize).toHaveBeenCalledTimes(1);
    });

    it('should call chart.resize() on every subsequent fire after the first', () => {
      fireResize(); // fire #2 → resize
      fireResize(); // fire #3 → resize
      expect(chartInstanceMock.resize).toHaveBeenCalledTimes(2);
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

    it('applies border color to xAxis and yAxis line color', () => {
      setThemeVars({ '--color-border': '#dddddd' });
      componentRef.setInput('options', STUB_OPTION);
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
  });
});
