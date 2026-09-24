import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CurrentAccountService } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  ProductionPlanningProductionOrderPositionStatusEnum as Status,
  type ProductionPlanningProductionOrderPosition,
} from '@src/src/app/aurora.types';
import {
  FlexRenderDirective,
  flexRenderComponent,
  type CellContext,
} from '@tanstack/angular-table';
import { ProductionOrderPositionListActionsCell } from './production-order-position-list-actions-cell.component';

function buildRow(status: Status): ProductionPlanningProductionOrderPosition {
  return { id: 'position-1', status } as ProductionPlanningProductionOrderPosition;
}

/**
 * Renders the cell exactly the way `useDataTable` does — through the real `FlexRenderDirective` —
 * so `injectFlexRenderContext()` resolves without manual DI setup (same technique as
 * `production-order-header-list-actions-cell.component.spec.ts`).
 */
@Component({
  imports: [FlexRenderDirective],
  template: `
    <ng-container *flexRender="cellContent; props: context()" />
  `,
})
class ActionsCellTestHost {
  readonly row = signal<ProductionPlanningProductionOrderPosition>(buildRow(Status.ON_HOLD));
  readonly onRequestEdit = vi.fn();
  readonly onRequestDelete = vi.fn();
  readonly onRequestClose = vi.fn();
  // #region AI customizations — position actions disabled (T-194 close batch; generalized in T-197
  // to Edit and Delete)
  readonly actionsDisabled = signal(false);
  // #endregion

  readonly context = (): CellContext<ProductionPlanningProductionOrderPosition, unknown> =>
    ({ row: { original: this.row() } }) as CellContext<
      ProductionPlanningProductionOrderPosition,
      unknown
    >;

  readonly cellContent = (
    _context: CellContext<ProductionPlanningProductionOrderPosition, unknown>,
  ) =>
    flexRenderComponent(ProductionOrderPositionListActionsCell, {
      inputs: {
        onRequestEdit: this.onRequestEdit,
        onRequestDelete: this.onRequestDelete,
        onRequestClose: this.onRequestClose,
        // #region AI customizations — position actions disabled (T-194 close batch; generalized
        // in T-197 to Edit and Delete): forwarded as a FUNCTION (mirrors
        // `production-order-position-list.component.ts`'s own forwarding), so the cell reads
        // `this.actionsDisabled` inside ITS OWN template rather than depending on this factory
        // being re-invoked.
        isActionsDisabled: () => this.actionsDisabled(),
        // #endregion
      },
    });
}

describe('ProductionOrderPositionListActionsCell — close batch action', () => {
  let fixture: ComponentFixture<ActionsCellTestHost>;
  let hasPermission: ReturnType<typeof vi.fn>;

  function setup(status: Status, permitted = true) {
    hasPermission = vi.fn().mockReturnValue(permitted);

    TestBed.configureTestingModule({
      imports: [
        ActionsCellTestHost,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
      providers: [{ provide: CurrentAccountService, useValue: { hasPermission } }],
    });
    fixture = TestBed.createComponent(ActionsCellTestHost);
    fixture.componentInstance.row.set(buildRow(status));
    fixture.detectChanges();
  }

  function openMenu() {
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    trigger.click();
    fixture.detectChanges();
  }

  function closeItem(): HTMLElement | null {
    return document.querySelector('[data-testid="close-menu-item"]');
  }

  function editItem(): HTMLElement | null {
    return document.querySelector('[data-testid="edit-menu-item"]');
  }

  function deleteItem(): HTMLElement | null {
    return document.querySelector('[data-testid="delete-menu-item"]');
  }

  afterEach(() => {
    // the dropdown portals into a CDK overlay container appended to document.body
    document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
  });

  it('renders the close action for an ON_HOLD position with the update permission', () => {
    setup(Status.ON_HOLD);
    openMenu();

    expect(closeItem()).not.toBeNull();
    expect(hasPermission).toHaveBeenCalledWith('productionPlanning.productionOrderPosition.update');
  });

  it('does not render the close action for an ON_HOLD position without the update permission', () => {
    setup(Status.ON_HOLD, false);
    openMenu();

    expect(closeItem()).toBeNull();
  });

  it('does not render the close action for a PENDING position', () => {
    setup(Status.PENDING);
    openMenu();

    expect(closeItem()).toBeNull();
  });

  it('does not render the close action for an IN_PROGRESS position', () => {
    setup(Status.IN_PROGRESS);
    openMenu();

    expect(closeItem()).toBeNull();
  });

  it('does not render the close action for a DONE position', () => {
    setup(Status.DONE);
    openMenu();

    expect(closeItem()).toBeNull();
  });

  it('invokes onRequestClose with the row when clicked', () => {
    setup(Status.ON_HOLD);
    openMenu();

    closeItem()?.click();

    expect(fixture.componentInstance.onRequestClose).toHaveBeenCalledWith(buildRow(Status.ON_HOLD));
  });

  // #region AI customizations — close batch action (T-194), regression test for the stale
  // `computed()` bug: cell instances are reused per row INDEX (no `getRowId`), so the SAME live
  // instance must react to a status change on its OWN context, not just to a freshly-created one.
  it('reacts to a status change on the SAME live cell instance (no getRowId, cells reused per index)', () => {
    setup(Status.ON_HOLD);
    openMenu();
    expect(closeItem()).not.toBeNull();

    // Same fixture, same cell instance: swap the row the context reads, exactly like a
    // refetch/close/sort/page reassigns the row displayed at a given index.
    fixture.componentInstance.row.set(buildRow(Status.DONE));
    fixture.detectChanges();
    expect(closeItem()).toBeNull();

    fixture.componentInstance.row.set(buildRow(Status.ON_HOLD));
    fixture.detectChanges();
    expect(closeItem()).not.toBeNull();
  });
  // #endregion

  // #region AI customizations — position actions disabled (T-194 close batch; generalized in
  // T-197 to Edit and Delete): a mutation must not discard unsaved header edits, so every item
  // stays visible (never hidden) but disabled while the embedding header form is dirty
  it('renders the close action disabled when isActionsDisabled is true, and does not invoke onRequestClose on click', () => {
    setup(Status.ON_HOLD);
    fixture.componentInstance.actionsDisabled.set(true);
    openMenu();

    const item = closeItem() as HTMLButtonElement | null;
    expect(item).not.toBeNull();
    expect(item?.disabled).toBe(true);

    item?.click();
    expect(fixture.componentInstance.onRequestClose).not.toHaveBeenCalled();
  });

  it('renders the close action enabled when isActionsDisabled is false (default)', () => {
    setup(Status.ON_HOLD);
    openMenu();

    const item = closeItem() as HTMLButtonElement | null;
    expect(item?.disabled).toBe(false);
  });

  it('renders Edit and Delete disabled when isActionsDisabled is true, and does not invoke their callbacks on click', () => {
    setup(Status.ON_HOLD);
    fixture.componentInstance.actionsDisabled.set(true);
    openMenu();

    const edit = editItem() as HTMLButtonElement | null;
    const del = deleteItem() as HTMLButtonElement | null;
    expect(edit).not.toBeNull();
    expect(del).not.toBeNull();
    expect(edit?.disabled).toBe(true);
    expect(del?.disabled).toBe(true);

    edit?.click();
    del?.click();
    expect(fixture.componentInstance.onRequestEdit).not.toHaveBeenCalled();
    expect(fixture.componentInstance.onRequestDelete).not.toHaveBeenCalled();
  });

  it('renders Edit and Delete enabled when isActionsDisabled is false (default)', () => {
    setup(Status.ON_HOLD);
    openMenu();

    const edit = editItem() as HTMLButtonElement | null;
    const del = deleteItem() as HTMLButtonElement | null;
    expect(edit?.disabled).toBe(false);
    expect(del?.disabled).toBe(false);
  });
  // #endregion
});
