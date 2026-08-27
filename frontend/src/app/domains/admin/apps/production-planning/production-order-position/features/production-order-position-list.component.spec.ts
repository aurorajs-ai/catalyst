import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of, throwError, type Observable } from 'rxjs';
import { vi } from 'vitest';
import ProductionOrderPositionListComponent from './production-order-position-list.component';

/** `operatorAccountsFetch` is `protected` on the component — narrow, typed escape hatch for the spy. */
interface OperatorAccountsFetchHost {
  operatorAccountsFetch: { get: () => Observable<unknown> };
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
      providers: [{ provide: ActivatedRoute, useValue: { snapshot: { data: {} } } }],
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
