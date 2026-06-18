/**
 * Tests for `IamAccountsByTypeChartWidget` (task 7.1).
 *
 * Scenarios tested:
 *   1. Renders the `<aurora-chart>` element when data loads.
 *   2. Apollo.query is called on init.
 *   3. chartOptions signal is non-null after data arrives.
 *
 * Strategy: override AuroraChart with a stub in every describe block to prevent
 * echarts from calling `afterNextRender`/ResizeObserver/setOption in JSDOM.
 * The stub shares the same `aurora-chart` selector, so the template wiring
 * (presence of the element, [options] binding) is still verified.
 * The chart facade's own lifecycle is tested in chart.component.spec.ts.
 */
import '@angular/compiler';
import { Component, input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { AuroraChart } from '../../../../../../@aurora/components/chart';
import IamAccountsByTypeChartWidget from './iam-accounts-by-type-chart.widget';

// ── Stub AuroraChart ──────────────────────────────────────────────────────────

/**
 * Minimal stand-in: same selector as AuroraChart, no echarts lifecycle.
 * Using overrideComponent to swap the real import for this stub prevents
 * echarts from running in JSDOM and causing cleanup errors.
 */
@Component({
  selector: 'aurora-chart',
  template: '<div data-testid="chart-stub"></div>',
})
class AuroraChartStub {
  readonly options = input<unknown>(null);
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeApolloMock(): Partial<Apollo> {
  return {
    query: vi.fn().mockReturnValue(
      of({
        data: {
          objects: [
            { id: '1', type: 'SERVICE' },
            { id: '2', type: 'USER' },
            { id: '3', type: 'USER' },
          ],
        },
        loading: false,
        networkStatus: 7,
      } as never),
    ),
  };
}

interface SetupResult {
  fixture: ComponentFixture<IamAccountsByTypeChartWidget>;
  apolloMock: Partial<Apollo>;
}

async function setup(): Promise<SetupResult> {
  const apolloMock = makeApolloMock();

  await TestBed.configureTestingModule({
    imports: [IamAccountsByTypeChartWidget],
    providers: [{ provide: Apollo, useValue: apolloMock }],
  })
    .overrideComponent(IamAccountsByTypeChartWidget, {
      // Remove the real AuroraChart (which pulls in echarts lifecycle)
      // and replace with a JSDOM-safe stub that shares the same selector.
      remove: { imports: [AuroraChart] },
      add: { imports: [AuroraChartStub] },
    })
    .compileComponents();

  return { fixture: TestBed.createComponent(IamAccountsByTypeChartWidget), apolloMock };
}

// ── 1. Renders the aurora-chart element ──────────────────────────────────────

describe('IamAccountsByTypeChartWidget — renders chart facade', () => {
  let fixture: ComponentFixture<IamAccountsByTypeChartWidget>;

  beforeEach(async () => {
    ({ fixture } = await setup());
  });

  it('renders aurora-chart host element when data loads', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    // If AuroraChart were not in the template, the element would be absent.
    const chartEl = fixture.nativeElement.querySelector('aurora-chart');
    expect(chartEl).not.toBeNull();
  });
});

// ── 2. Apollo query called on init ────────────────────────────────────────────

describe('IamAccountsByTypeChartWidget — Apollo query on init', () => {
  it('calls Apollo.query at least once on component init', async () => {
    const { fixture, apolloMock } = await setup();
    fixture.detectChanges();
    await fixture.whenStable();

    // If the component did not call query on init, the spy would show 0 calls.
    expect((apolloMock.query as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThanOrEqual(
      1,
    );
  });
});

// ── 3. chartOptions signal is non-null after data ─────────────────────────────

describe('IamAccountsByTypeChartWidget — chartOptions signal', () => {
  it('chartOptions() is non-null after query resolves', async () => {
    const { fixture } = await setup();

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    // The component must expose a chartOptions() signal that becomes non-null
    // once data loads. If the signal stayed null the chart renders blank.
    expect(fixture.componentInstance.chartOptions()).not.toBeNull();
  });
});
