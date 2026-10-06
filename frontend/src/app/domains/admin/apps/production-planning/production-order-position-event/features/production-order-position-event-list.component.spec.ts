import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { BreadcrumbService } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  ProductionPlanningProductionOrderPositionEventStatusEnum as EventStatus,
  type ProductionPlanningProductionOrderPositionEvent,
} from '@src/src/app/aurora.types';
import { EMPTY, NEVER, of, throwError, type Observable } from 'rxjs';
import { FinishEventFlowService } from '../../shared';
import ProductionOrderPositionEventListComponent from './production-order-position-event-list.component';

interface ListHost {
  list: { paginate: (input: unknown) => Observable<unknown> };
  paginated: {
    refetch: () => Promise<void>;
    table: { getAllLeafColumns: () => Array<{ id: string }> };
    data: () => { rows: unknown[] };
  };
  onFinish: (event: ProductionPlanningProductionOrderPositionEvent) => void;
  columns: () => Array<{ id?: string; cell?: unknown }>;
}

/** Lets the async subscriber (refetch + emit) run to completion. */
const flush = () => new Promise((resolve) => setTimeout(resolve));

const EMPTY_PAGE = { rows: [], count: 0, total: 0 };

function buildEvent(status = EventStatus.IN_PROGRESS) {
  return {
    id: 'event-1',
    status,
    process: { isWeightRequired: true },
  } as ProductionPlanningProductionOrderPositionEvent;
}

@Component({
  imports: [ProductionOrderPositionEventListComponent],
  template: `
    <au-production-order-position-event-list
      [mode]="mode()"
      [parentFilter]="parentFilter()"
      [finishDisabled]="finishDisabled()"
      (eventFinished)="finished()"
    />
  `,
})
class TestHost {
  readonly mode = signal<'standalone' | 'embed'>('embed');
  readonly parentFilter = signal<{ field: string; value: string } | null>({
    field: 'productionOrderPositionId',
    value: 'position-1',
  });
  readonly finishDisabled = signal(false);
  readonly finished = vi.fn();
}

describe('ProductionOrderPositionEventListComponent', () => {
  let fixture: ComponentFixture<TestHost>;
  let start: ReturnType<typeof vi.fn>;
  let routeData: Record<string, unknown>;

  function setup(
    mode: 'standalone' | 'embed',
    paginate: () => Observable<unknown> = () => of(EMPTY_PAGE),
    finishDisabled = false,
  ) {
    start = vi.fn().mockReturnValue(of(true));
    TestBed.configureTestingModule({
      imports: [
        TestHost,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { data: routeData } } },
        { provide: FinishEventFlowService, useValue: { start } },
      ],
    });
    fixture = TestBed.createComponent(TestHost);
    fixture.componentInstance.mode.set(mode);
    fixture.componentInstance.finishDisabled.set(finishDisabled);
    if (mode === 'standalone') fixture.componentInstance.parentFilter.set(null);
    const listEl = fixture.debugElement.children[0];
    // the list instance exists right after createComponent, before the first detectChanges
    host(listEl.componentInstance).list.paginate = vi.fn(paginate);
    vi.spyOn(host(listEl.componentInstance).paginated, 'refetch');
    return host(listEl.componentInstance);
  }

  const host = (instance: unknown) => instance as ListHost;
  const paginateInput = (h: ListHost) =>
    (h.list.paginate as ReturnType<typeof vi.fn>).mock.calls[0][0] as {
      query: { where: unknown; order: Array<{ field: string; dir: string }>; relations: object };
    };

  beforeEach(() => {
    routeData = {};
  });

  describe('embed mode', () => {
    it('constrains the query to the parent lot and orders by startAt ascending', () => {
      const h = setup('embed');
      fixture.detectChanges();

      const { query } = paginateInput(h);
      expect(query.where).toEqual({ productionOrderPositionId: { eq: 'position-1' } });
      expect(query.order[0]).toEqual({ field: 'startAt', dir: 'asc' });
    });

    it('refetches on init (no route resolver seeds the embedded table)', () => {
      const h = setup('embed');
      fixture.detectChanges();

      expect(h.paginated.refetch).toHaveBeenCalledTimes(1);
      expect(h.list.paginate).toHaveBeenCalledTimes(1);
    });

    it('does not seed from route data', () => {
      routeData = { pagination: { pagination: { rows: [{ id: 'stale' }], count: 1, total: 1 } } };
      const h = setup('embed', () => NEVER);
      fixture.detectChanges();

      expect(h.paginated.data().rows).toEqual([]);
    });

    it('uses the embed column set (no lot column) and still loads the process relation', () => {
      const h = setup('embed');
      fixture.detectChanges();

      const ids = h.paginated.table.getAllLeafColumns().map((c) => c.id);
      expect(ids).not.toContain('productionOrderPosition.code');
      expect(ids).toContain('process.name');
      expect(Object.keys(paginateInput(h).query.relations)).not.toContain(
        'productionOrderPosition',
      );
    });

    it('renders no title and no "new" link', () => {
      setup('embed');
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('h1')).toBeNull();
      expect(fixture.nativeElement.querySelector('[data-testid="new-event-link"]')).toBeNull();
    });
  });

  describe('breadcrumbs', () => {
    const crumbs = () => TestBed.inject(BreadcrumbService);

    it('leaves the host page breadcrumb untouched in embed mode, also after destroy', () => {
      setup('embed');
      crumbs().set([{ translation: 'navigation.HostPage' }]);
      fixture.detectChanges();

      expect(crumbs().items()).toEqual([{ translation: 'navigation.HostPage' }]);

      fixture.destroy();
      expect(crumbs().items()).toEqual([{ translation: 'navigation.HostPage' }]);
    });

    it('sets its own breadcrumb in standalone mode and clears it on destroy', () => {
      setup('standalone');
      fixture.detectChanges();

      expect(crumbs().items()).toEqual([
        { translation: 'navigation.ProductionOrderPositionEvents' },
      ]);

      fixture.destroy();
      expect(crumbs().items()).toEqual([]);
    });
  });

  describe('finishDisabled', () => {
    const actionInputs = (h: ListHost) => {
      const actions = h.columns().find((column) => column.id === 'actions');
      return (actions!.cell as () => { inputs: Record<string, unknown> })().inputs;
    };

    it('wires the finish action in embed mode by default', () => {
      const h = setup('embed');
      fixture.detectChanges();

      expect(actionInputs(h)).toHaveProperty('onRequestFinish');
    });

    it('does not wire the finish action in embed mode while finishDisabled is true', () => {
      const h = setup('embed', undefined, true);
      fixture.detectChanges();

      expect(actionInputs(h)).not.toHaveProperty('onRequestFinish');
    });
  });

  describe('standalone mode (unchanged behaviour)', () => {
    it('seeds from the route resolver and does not refetch on init', () => {
      routeData = {
        pagination: { pagination: { rows: [{ id: 'seeded' }], count: 1, total: 1 } },
      };
      const h = setup('standalone');
      fixture.detectChanges();

      expect(h.paginated.data().rows).toEqual([{ id: 'seeded' }]);
      expect(h.list.paginate).not.toHaveBeenCalled();
    });

    it('keeps the lot column, the title and the "new" link, with no parent constraint', () => {
      const h = setup('standalone');
      fixture.detectChanges();
      void h.paginated.refetch();

      expect(h.paginated.table.getAllLeafColumns().map((c) => c.id)).toContain(
        'productionOrderPosition.code',
      );
      expect(fixture.nativeElement.querySelector('h1')).not.toBeNull();
      expect(fixture.nativeElement.querySelector('[data-testid="new-event-link"]')).not.toBeNull();
      expect(paginateInput(h).query.where).toBeUndefined();
    });
  });

  describe.each(['standalone', 'embed'] as const)('finish action (%s)', (mode) => {
    it('starts the finish flow with the event, then refetches and emits eventFinished', async () => {
      const h = setup(mode);
      fixture.detectChanges();
      const refetch = h.paginated.refetch as ReturnType<typeof vi.fn>;
      refetch.mockClear();
      const event = buildEvent();

      h.onFinish(event);
      await vi.waitFor(() => expect(fixture.componentInstance.finished).toHaveBeenCalledTimes(1));

      expect(start).toHaveBeenCalledWith(event);
      expect(refetch).toHaveBeenCalledTimes(1);
    });

    it('neither refetches nor emits when the user cancels the flow', async () => {
      const h = setup(mode);
      fixture.detectChanges();
      const refetch = h.paginated.refetch as ReturnType<typeof vi.fn>;
      refetch.mockClear();
      start.mockReturnValue(EMPTY);

      h.onFinish(buildEvent());
      await flush();

      expect(refetch).not.toHaveBeenCalled();
      expect(fixture.componentInstance.finished).not.toHaveBeenCalled();
    });

    it('neither refetches nor emits when the finish mutation fails', async () => {
      const h = setup(mode);
      fixture.detectChanges();
      const refetch = h.paginated.refetch as ReturnType<typeof vi.fn>;
      refetch.mockClear();
      start.mockReturnValue(throwError(() => new Error('400')));

      h.onFinish(buildEvent());
      await flush();

      expect(refetch).not.toHaveBeenCalled();
      expect(fixture.componentInstance.finished).not.toHaveBeenCalled();
    });
  });
});
