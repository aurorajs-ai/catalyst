import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CurrentAccountService } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  ProductionPlanningProductionOrderHeaderStatusEnum as Status,
  type ProductionPlanningProductionOrderHeader,
} from '@src/src/app/aurora.types';
import {
  FlexRenderDirective,
  flexRenderComponent,
  type CellContext,
} from '@tanstack/angular-table';
import { ProductionOrderHeaderListActionsCell } from './production-order-header-list-actions-cell.component';

function buildRow(status: Status): ProductionPlanningProductionOrderHeader {
  return { id: 'header-1', status } as ProductionPlanningProductionOrderHeader;
}

/**
 * Renders the cell exactly the way `useDataTable` does — through the real
 * `FlexRenderDirective` — so `injectFlexRenderContext()` resolves without manual DI setup
 * (see `data-table.component.spec.ts` for the same technique).
 */
@Component({
  imports: [FlexRenderDirective],
  template: `
    <ng-container *flexRender="cellContent; props: context()" />
  `,
})
class ActionsCellTestHost {
  readonly row = signal<ProductionPlanningProductionOrderHeader>(buildRow(Status.PENDING));
  readonly onRequestEdit = vi.fn();
  readonly onRequestDelete = vi.fn();
  readonly onRequestProvision = vi.fn();

  readonly context = (): CellContext<ProductionPlanningProductionOrderHeader, unknown> =>
    ({ row: { original: this.row() } }) as CellContext<
      ProductionPlanningProductionOrderHeader,
      unknown
    >;

  // takes the (unused) context param so TS infers the directive's TProps from it — matching
  // the real column-def shape `cell: (info: CellContext<T, unknown>) => flexRenderComponent(...)`
  readonly cellContent = (
    _context: CellContext<ProductionPlanningProductionOrderHeader, unknown>,
  ) =>
    flexRenderComponent(ProductionOrderHeaderListActionsCell, {
      inputs: {
        onRequestEdit: this.onRequestEdit,
        onRequestDelete: this.onRequestDelete,
        onRequestProvision: this.onRequestProvision,
      },
    });
}

describe('ProductionOrderHeaderListActionsCell — provision action', () => {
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

  function provisionItem(): HTMLElement | null {
    return document.querySelector('[data-testid="provision-menu-item"]');
  }

  afterEach(() => {
    // the dropdown portals into a CDK overlay container appended to document.body
    document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
  });

  it('renders the provision action for a PENDING campaign with the update permission', () => {
    setup(Status.PENDING);
    openMenu();

    expect(provisionItem()).not.toBeNull();
    expect(hasPermission).toHaveBeenCalledWith('productionPlanning.productionOrderHeader.update');
  });

  it('does not render the provision action for a PROVISIONED campaign', () => {
    setup(Status.PROVISIONED);
    openMenu();

    expect(provisionItem()).toBeNull();
  });

  it('does not render the provision action for an IN_PROGRESS campaign', () => {
    setup(Status.IN_PROGRESS);
    openMenu();

    expect(provisionItem()).toBeNull();
  });

  it('does not render the provision action for a PENDING campaign without the update permission', () => {
    setup(Status.PENDING, false);
    openMenu();

    expect(provisionItem()).toBeNull();
  });

  it('invokes onRequestProvision with the row when clicked', () => {
    setup(Status.PENDING);
    openMenu();

    provisionItem()?.click();

    expect(fixture.componentInstance.onRequestProvision).toHaveBeenCalledWith(
      buildRow(Status.PENDING),
    );
  });
});
