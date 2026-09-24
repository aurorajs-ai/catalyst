import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  ProductionPlanningProductionOrderPositionStatusEnum as PositionStatus,
  type ProductionPlanningProductionOrderPosition,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, throwError, type Observable } from 'rxjs';
import { vi } from 'vitest';
import ProductionOrderPositionListComponent from './production-order-position-list.component';

/** `operatorAccountsFetch` is `protected` on the component — narrow, typed escape hatch for the spy. */
interface OperatorAccountsFetchHost {
  operatorAccountsFetch: { get: () => Observable<unknown> };
}

/**
 * `positionToClose`/`onClose`/`onConfirmClose` are the close-batch flow's internal wiring —
 * narrow, typed escape hatch mirroring `OperatorAccountsFetchHost` above. `paginated.refetch` and
 * `positionClosed` are exercised through the same cast since the template is never rendered in
 * this spec file (see the class doc comment on the operator-accounts describe block).
 */
interface CloseBatchHost {
  onClose: (productionOrderPosition: ProductionPlanningProductionOrderPosition) => void;
  onConfirmClose: () => Promise<void>;
  paginated: { refetch: () => Promise<void> };
  positionClosed: { emit: () => void; subscribe: (fn: () => void) => void };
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
 * `positionClosed` so the embedding campaign detail can refresh too (a position close may cascade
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

  it('refreshes the list and emits positionClosed after a successful close', async () => {
    const emitSpy = vi.fn();
    closeBatchHost.positionClosed.subscribe(emitSpy);

    closeBatchHost.onClose(buildPosition());
    await closeBatchHost.onConfirmClose();

    expect(closeBatchHost.paginated.refetch).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('does not refresh nor emit positionClosed when the mutation fails (e.g. a non-ON_HOLD position rejected with a 400)', async () => {
    apolloMutate.mockReturnValue(throwError(() => new Error('400: position is not ON_HOLD')));
    const emitSpy = vi.fn();
    closeBatchHost.positionClosed.subscribe(emitSpy);

    closeBatchHost.onClose(buildPosition());
    await closeBatchHost.onConfirmClose();

    expect(closeBatchHost.paginated.refetch).not.toHaveBeenCalled();
    expect(emitSpy).not.toHaveBeenCalled();
  });
});
