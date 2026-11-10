import '@angular/compiler';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { BreadcrumbService } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { HlmDialogService } from '@spartan-ng/helm/dialog';
import {
  ProductionPlanningProductionOrderPositionStatusEnum as PositionStatus,
  type ProductionPlanningProductionOrderPosition,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, throwError, type Observable } from 'rxjs';
import { vi } from 'vitest';
import { ProductionOrderPositionEventsDialog } from '../../production-order-position-event';
import ProductionOrderPositionListComponent from './production-order-position-list.component';

/** `operatorAccountsFetch` is `protected` on the component — narrow, typed escape hatch for the spy. */
interface OperatorAccountsFetchHost {
  operatorAccountsFetch: { get: () => Observable<unknown> };
}

/**
 * `positionToClose`/`onClose`/`onConfirmClose` are the close-batch flow's internal wiring —
 * narrow, typed escape hatch mirroring `OperatorAccountsFetchHost` above. `paginated.refetch` and
 * `positionsChanged` are exercised through the same cast since the template is never rendered in
 * this spec file (see the class doc comment on the operator-accounts describe block).
 */
interface CloseBatchHost {
  onClose: (productionOrderPosition: ProductionPlanningProductionOrderPosition) => void;
  onConfirmClose: () => Promise<void>;
  paginated: { refetch: () => Promise<void> };
  positionsChanged: { emit: () => void; subscribe: (fn: () => void) => void };
}

/**
 * `paginated` is `protected` — narrow, typed escape hatch for the refetch spy, mirroring
 * `CloseBatchHost` above.
 */
interface PaginatedRefetchHost {
  paginated: { refetch: () => Promise<void> };
}

/**
 * `shell.save` and `shell.list.deleteById` are typed loosely upstream (optional / generic) because
 * an aggregate MAY exclude create, update or delete (`excludedOperations`) — this aggregate does
 * not, so the narrow cast asserts what is true for THIS component's config, mirroring the other
 * host interfaces in this file.
 */
interface ShellMutationsHost {
  shell: {
    save: (value: ProductionPlanningProductionOrderPosition, mode: 'new' | 'edit') => Promise<void>;
    list: { deleteById: (id: string) => Observable<unknown> };
  };
}

function buildPosition(
  status: PositionStatus = PositionStatus.ON_HOLD,
): ProductionPlanningProductionOrderPosition {
  return { id: 'position-1', status } as ProductionPlanningProductionOrderPosition;
}

/**
 * Dialog-opening bug (review finding 1, add-position-operator-selector): `loadOperatorAccounts()`
 * sets the once-loaded flag BEFORE subscribing (design.md D2 — collapse two quick openings into
 * one query). Template is NOT rendered (no `detectChanges`), following the twin forms' spec
 * convention — only `onNew()` and the operator-accounts fetch are exercised.
 */
describe('ProductionOrderPositionListComponent (operator accounts catalog)', () => {
  let fixture: ComponentFixture<ProductionOrderPositionListComponent>;
  let component: ProductionOrderPositionListComponent;
  let operatorAccountsFetchHost: OperatorAccountsFetchHost;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        ProductionOrderPositionListComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: {} } } },
        // The component injects `Apollo` for the close-batch action (T-194); this describe block
        // never triggers it, but the injection happens at construction time regardless.
        { provide: Apollo, useValue: { mutate: vi.fn(), query: vi.fn() } },
      ],
    });
    fixture = TestBed.createComponent(ProductionOrderPositionListComponent);
    component = fixture.componentInstance;
    operatorAccountsFetchHost = component as unknown as OperatorAccountsFetchHost;
  });

  it('retries the operator accounts fetch on a later dialog open after a failed fetch', () => {
    const getSpy = vi
      .spyOn(operatorAccountsFetchHost.operatorAccountsFetch, 'get')
      .mockReturnValueOnce(throwError(() => new Error('network error')));

    component.onNew();
    expect(getSpy).toHaveBeenCalledTimes(1);

    getSpy.mockReturnValueOnce(of({} as never));
    component.onNew();

    // Stuck-flag bug: without an error handler resetting `operatorAccountsLoaded`, this second
    // `onNew()` short-circuits on the once-flag and never calls `get()` again.
    expect(getSpy).toHaveBeenCalledTimes(2);
  });

  it('does not refetch a second dialog open after a SUCCESSFUL fetch (the once-per-session guard still holds)', () => {
    const getSpy = vi
      .spyOn(operatorAccountsFetchHost.operatorAccountsFetch, 'get')
      .mockReturnValue(of({} as never));

    component.onNew();
    component.onNew();

    expect(getSpy).toHaveBeenCalledTimes(1);
  });
});

/**
 * Close batch action (T-194): `onClose` only opens the confirmation (no mutation fires from
 * opening alone — the alert-dialog's cancel button never calls `onConfirmClose`, so exercising
 * `onClose` in isolation is the unit-level proxy for "cancelling sends nothing"); `onConfirmClose`
 * sends the mutation with the row id and, only on success, refreshes the list and emits
 * `positionsChanged` so the embedding campaign detail can refresh too (a position close may cascade
 * the header to DONE).
 */
describe('ProductionOrderPositionListComponent (close batch action)', () => {
  let fixture: ComponentFixture<ProductionOrderPositionListComponent>;
  let component: ProductionOrderPositionListComponent;
  let closeBatchHost: CloseBatchHost;
  let apolloMutate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    apolloMutate = vi
      .fn()
      .mockReturnValue(of({ data: { productionPlanningCloseProductionOrderPosition: true } }));

    TestBed.configureTestingModule({
      imports: [
        ProductionOrderPositionListComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: {} } } },
        { provide: Apollo, useValue: { mutate: apolloMutate, query: vi.fn() } },
      ],
    });
    fixture = TestBed.createComponent(ProductionOrderPositionListComponent);
    component = fixture.componentInstance;
    closeBatchHost = component as unknown as CloseBatchHost;
    vi.spyOn(closeBatchHost.paginated, 'refetch').mockResolvedValue(undefined);
  });

  it('does not send the close mutation merely by opening the confirmation dialog', () => {
    closeBatchHost.onClose(buildPosition());

    expect(apolloMutate).not.toHaveBeenCalled();
  });

  it('sends the close mutation with the row id when confirmed', async () => {
    closeBatchHost.onClose(buildPosition());
    await closeBatchHost.onConfirmClose();

    expect(apolloMutate).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { id: 'position-1' } }),
    );
  });

  it('refreshes the list and emits positionsChanged after a successful close', async () => {
    const emitSpy = vi.fn();
    closeBatchHost.positionsChanged.subscribe(emitSpy);

    closeBatchHost.onClose(buildPosition());
    await closeBatchHost.onConfirmClose();

    expect(closeBatchHost.paginated.refetch).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('does not refresh nor emit positionsChanged when the mutation fails (e.g. a non-ON_HOLD position rejected with a 400)', async () => {
    apolloMutate.mockReturnValue(throwError(() => new Error('400: position is not ON_HOLD')));
    const emitSpy = vi.fn();
    closeBatchHost.positionsChanged.subscribe(emitSpy);

    closeBatchHost.onClose(buildPosition());
    await closeBatchHost.onConfirmClose();

    expect(closeBatchHost.paginated.refetch).not.toHaveBeenCalled();
    expect(emitSpy).not.toHaveBeenCalled();
  });
});

/**
 * `positionsChanged` generalization (T-197): close batch (T-194) already refreshes the header on
 * success; create, edit and delete must do the same, since the header's `totalWeight` /
 * `totalProcessedWeight` / `totalDuration` fields are accumulated from position-level data
 * (`cliter/production-planning/production-order-header.module.yaml`).
 */
describe('ProductionOrderPositionListComponent (positionsChanged on save and delete)', () => {
  let fixture: ComponentFixture<ProductionOrderPositionListComponent>;
  let component: ProductionOrderPositionListComponent;
  let paginatedHost: PaginatedRefetchHost;
  let shellHost: ShellMutationsHost;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        ProductionOrderPositionListComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: {} } } },
        { provide: Apollo, useValue: { mutate: vi.fn(), query: vi.fn() } },
      ],
    });
    fixture = TestBed.createComponent(ProductionOrderPositionListComponent);
    component = fixture.componentInstance;
    paginatedHost = component as unknown as PaginatedRefetchHost;
    shellHost = component as unknown as ShellMutationsHost;
    vi.spyOn(paginatedHost.paginated, 'refetch').mockResolvedValue(undefined);
  });

  it('emits positionsChanged after a successful create', async () => {
    vi.spyOn(shellHost.shell, 'save').mockResolvedValue(undefined);
    const emitSpy = vi.fn();
    component.positionsChanged.subscribe(emitSpy);
    component.dialogMode.set('new');

    await component.onDialogSave(buildPosition());

    expect(paginatedHost.paginated.refetch).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('emits positionsChanged after a successful edit', async () => {
    vi.spyOn(shellHost.shell, 'save').mockResolvedValue(undefined);
    const emitSpy = vi.fn();
    component.positionsChanged.subscribe(emitSpy);
    component.dialogMode.set('edit');

    await component.onDialogSave(buildPosition());

    expect(paginatedHost.paginated.refetch).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('does not emit positionsChanged when the save mutation fails', async () => {
    vi.spyOn(shellHost.shell, 'save').mockRejectedValue(new Error('network error'));
    const emitSpy = vi.fn();
    component.positionsChanged.subscribe(emitSpy);

    await component.onDialogSave(buildPosition());

    expect(paginatedHost.paginated.refetch).not.toHaveBeenCalled();
    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('emits positionsChanged after a successful delete', async () => {
    vi.spyOn(shellHost.shell.list, 'deleteById').mockReturnValue(of(true));
    const emitSpy = vi.fn();
    component.positionsChanged.subscribe(emitSpy);
    component.productionOrderPositionToDelete.set(buildPosition());

    await component.onConfirmDelete();

    expect(paginatedHost.paginated.refetch).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('does not emit positionsChanged when the delete mutation fails', async () => {
    vi.spyOn(shellHost.shell.list, 'deleteById').mockReturnValue(
      throwError(() => new Error('400: cannot delete')),
    );
    const emitSpy = vi.fn();
    component.positionsChanged.subscribe(emitSpy);
    component.productionOrderPositionToDelete.set(buildPosition());

    await component.onConfirmDelete();

    expect(paginatedHost.paginated.refetch).not.toHaveBeenCalled();
    expect(emitSpy).not.toHaveBeenCalled();
  });
});

/**
 * `positionActionsDisabled` — New button (T-197): generalizes the T-194 `closeDisabled` input
 * (previously forwarded only to the actions cell) so it ALSO disables the list's own "New
 * position" toolbar button, since a create is a position mutation like any other.
 */
describe('ProductionOrderPositionListComponent (positionActionsDisabled — New button)', () => {
  let fixture: ComponentFixture<ProductionOrderPositionListComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        ProductionOrderPositionListComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: {} } } },
        { provide: Apollo, useValue: { mutate: vi.fn(), query: vi.fn() } },
      ],
    });
    fixture = TestBed.createComponent(ProductionOrderPositionListComponent);
  });

  function newButton(): HTMLButtonElement | null {
    return fixture.nativeElement.querySelector('[data-testid="new-position-button"]');
  }

  it('enables the New button by default', () => {
    fixture.detectChanges();

    expect(newButton()?.disabled).toBe(false);
  });

  it('disables the New button while positionActionsDisabled is true', () => {
    fixture.componentRef.setInput('positionActionsDisabled', true);
    fixture.detectChanges();

    expect(newButton()?.disabled).toBe(true);
  });
});

/**
 * Events column + events dialog (T-244). The list is rendered through a real host so `mode="embed"`
 * is bound the way production binds it — AFTER construction — which is exactly what the lazy
 * column derivation has to survive.
 */
@Component({
  imports: [ProductionOrderPositionListComponent],
  template: `
    <au-production-order-position-list
      [mode]="mode"
      [parentFilter]="{ field: 'productionOrderHeaderId', value: 'header-1' }"
      [positionActionsDisabled]="actionsDisabled"
      (positionsChanged)="positionsChanged()"
    />
  `,
})
class EventsTestHost {
  mode: 'standalone' | 'embed' = 'embed';
  actionsDisabled = false;
  readonly positionsChanged = vi.fn();
}

interface PaginateInput {
  query: { relations?: Record<string, unknown> };
}

interface EventsHost {
  shell: { list: { paginate: (input: PaginateInput) => Observable<unknown> } };
  paginated: {
    refetch: () => Promise<void>;
    table: { getAllLeafColumns: () => Array<{ id: string }> };
  };
  onOpenEvents: (position: ProductionPlanningProductionOrderPosition) => void;
}

describe('ProductionOrderPositionListComponent (events column and dialog)', () => {
  let fixture: ComponentFixture<EventsTestHost>;
  let open: ReturnType<typeof vi.fn>;
  let paginate: ReturnType<typeof vi.fn<(input: PaginateInput) => Observable<unknown>>>;

  function setup(mode: 'standalone' | 'embed', actionsDisabled = false) {
    open = vi.fn();
    TestBed.configureTestingModule({
      imports: [
        EventsTestHost,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: {} } } },
        { provide: Apollo, useValue: { mutate: vi.fn(), query: vi.fn() } },
        { provide: HlmDialogService, useValue: { open } },
      ],
    });
    fixture = TestBed.createComponent(EventsTestHost);
    fixture.componentInstance.mode = mode;
    fixture.componentInstance.actionsDisabled = actionsDisabled;
    const list = fixture.debugElement.children[0].componentInstance as EventsHost;
    paginate = vi.fn((_input: PaginateInput): Observable<unknown> =>
      of({ rows: [], count: 0, total: 0 }),
    );
    list.shell.list.paginate = paginate;
    fixture.detectChanges();
    return list;
  }

  it('shows the events column in embed mode and requests the events relation', () => {
    const list = setup('embed');

    expect(list.paginated.table.getAllLeafColumns().map((c) => c.id)).toContain('events');
    expect(paginate.mock.calls[0][0].query.relations).toMatchObject({ events: true });
  });

  it('leaves the host page breadcrumb untouched in embed mode, also after destroy', () => {
    setup('embed');
    const crumbs = TestBed.inject(BreadcrumbService);
    crumbs.set([{ translation: 'navigation.HostPage' }]);
    fixture.detectChanges();

    expect(crumbs.items()).toEqual([{ translation: 'navigation.HostPage' }]);

    fixture.destroy();
    expect(crumbs.items()).toEqual([{ translation: 'navigation.HostPage' }]);
  });

  it('uses the embed column set (no campaign column) once bound as embed', () => {
    const list = setup('embed');

    expect(list.paginated.table.getAllLeafColumns().map((c) => c.id)).not.toContain(
      'productionOrderHeader.code',
    );
  });

  it('keeps the standalone list free of the events column and relation', async () => {
    const list = setup('standalone');
    await list.paginated.refetch();

    expect(list.paginated.table.getAllLeafColumns().map((c) => c.id)).not.toContain('events');
    expect(paginate.mock.calls.at(-1)?.[0].query.relations).not.toHaveProperty('events');
  });

  it('opens the events dialog for the clicked lot', () => {
    const list = setup('embed');

    list.onOpenEvents({
      id: 'position-1',
      code: 'L-001',
    } as ProductionPlanningProductionOrderPosition);

    expect(open).toHaveBeenCalledTimes(1);
    const [component, config] = open.mock.calls[0];
    expect(component).toBe(ProductionOrderPositionEventsDialog);
    expect(config.context).toMatchObject({ positionId: 'position-1', positionCode: 'L-001' });
  });

  it.each([true, false])(
    'hands the dialog finishDisabled=%s when positionActionsDisabled is %s at open time',
    (disabled) => {
      const list = setup('embed', disabled);

      list.onOpenEvents({
        id: 'position-1',
        code: 'L-001',
      } as ProductionPlanningProductionOrderPosition);

      expect(open.mock.calls[0][1].context.finishDisabled).toBe(disabled);
    },
  );

  it('refetches the lots and emits positionsChanged when an event is finished in the dialog', async () => {
    const list = setup('embed');
    const refetch = vi.spyOn(list.paginated, 'refetch').mockResolvedValue(undefined);
    list.onOpenEvents({
      id: 'position-1',
      code: 'L-001',
    } as ProductionPlanningProductionOrderPosition);
    const { onEventFinished } = open.mock.calls[0][1].context;

    onEventFinished();
    await vi.waitFor(() =>
      expect(fixture.componentInstance.positionsChanged).toHaveBeenCalledTimes(1),
    );

    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('does nothing to the lots merely by opening the dialog', () => {
    const list = setup('embed');
    const refetch = vi.spyOn(list.paginated, 'refetch').mockResolvedValue(undefined);

    list.onOpenEvents({
      id: 'position-1',
      code: 'L-001',
    } as ProductionPlanningProductionOrderPosition);

    expect(refetch).not.toHaveBeenCalled();
    expect(fixture.componentInstance.positionsChanged).not.toHaveBeenCalled();
  });
});
