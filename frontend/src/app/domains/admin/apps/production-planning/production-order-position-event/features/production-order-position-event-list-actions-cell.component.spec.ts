import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  ProductionPlanningProductionOrderPositionEventStatusEnum as EventStatus,
  type ProductionPlanningProductionOrderPositionEvent,
} from '@src/src/app/aurora.types';
import {
  FlexRenderDirective,
  flexRenderComponent,
  type CellContext,
} from '@tanstack/angular-table';
import { ProductionOrderPositionEventListActionsCell } from './production-order-position-event-list-actions-cell.component';

function buildRow(status: EventStatus): ProductionPlanningProductionOrderPositionEvent {
  return { id: 'event-1', status } as ProductionPlanningProductionOrderPositionEvent;
}

/** Renders the cell through the real `FlexRenderDirective`, like `useDataTable` does. */
@Component({
  imports: [FlexRenderDirective],
  template: `
    <ng-container *flexRender="cellContent; props: context()" />
  `,
})
class ActionsCellTestHost {
  readonly row = signal<ProductionPlanningProductionOrderPositionEvent>(
    buildRow(EventStatus.IN_PROGRESS),
  );
  readonly withEditDelete = signal(true);
  readonly withFinish = signal(true);
  readonly onRequestEdit = vi.fn();
  readonly onRequestDelete = vi.fn();
  readonly onRequestFinish = vi.fn();

  readonly context = (): CellContext<ProductionPlanningProductionOrderPositionEvent, unknown> =>
    ({ row: { original: this.row() } }) as CellContext<
      ProductionPlanningProductionOrderPositionEvent,
      unknown
    >;

  readonly cellContent = (
    _context: CellContext<ProductionPlanningProductionOrderPositionEvent, unknown>,
  ) =>
    flexRenderComponent(ProductionOrderPositionEventListActionsCell, {
      inputs: {
        ...(this.withEditDelete()
          ? { onRequestEdit: this.onRequestEdit, onRequestDelete: this.onRequestDelete }
          : {}),
        ...(this.withFinish() ? { onRequestFinish: this.onRequestFinish } : {}),
      },
    });
}

describe('ProductionOrderPositionEventListActionsCell — finish action', () => {
  let fixture: ComponentFixture<ActionsCellTestHost>;

  function setup(status: EventStatus, withEditDelete = true, withFinish = true) {
    TestBed.configureTestingModule({
      imports: [
        ActionsCellTestHost,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
    });
    fixture = TestBed.createComponent(ActionsCellTestHost);
    fixture.componentInstance.row.set(buildRow(status));
    fixture.componentInstance.withEditDelete.set(withEditDelete);
    fixture.componentInstance.withFinish.set(withFinish);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button')?.click();
    fixture.detectChanges();
  }

  const trigger = () =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button');

  const finishItem = () => document.querySelector<HTMLElement>('[data-testid="finish-menu-item"]');
  const editItem = () => document.querySelector<HTMLElement>('[data-testid="edit-menu-item"]');
  const deleteItem = () => document.querySelector<HTMLElement>('[data-testid="delete-menu-item"]');

  afterEach(() => {
    document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
  });

  it('renders the finish action for an IN_PROGRESS event', () => {
    setup(EventStatus.IN_PROGRESS);

    expect(finishItem()).not.toBeNull();
  });

  it('does not render the finish action for a DONE event', () => {
    setup(EventStatus.DONE);

    expect(finishItem()).toBeNull();
  });

  it('calls onRequestFinish with the row event when the finish item is clicked', () => {
    setup(EventStatus.IN_PROGRESS);

    finishItem()!.click();

    expect(fixture.componentInstance.onRequestFinish).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'event-1' }),
    );
  });

  it('keeps edit and delete items in the standalone wiring', () => {
    setup(EventStatus.IN_PROGRESS);

    expect(editItem()).not.toBeNull();
    expect(deleteItem()).not.toBeNull();
  });

  it('hides edit and delete when their handlers are not wired (embedded dialog)', () => {
    setup(EventStatus.IN_PROGRESS, false);

    expect(editItem()).toBeNull();
    expect(deleteItem()).toBeNull();
    expect(finishItem()).not.toBeNull();
  });

  it('renders the menu trigger when at least one item is available', () => {
    setup(EventStatus.IN_PROGRESS);

    expect(trigger()).not.toBeNull();
  });

  it('renders no menu trigger when no item is available (finish not wired, or DONE event)', () => {
    setup(EventStatus.IN_PROGRESS, false, false);
    expect(trigger()).toBeNull();
    TestBed.resetTestingModule();

    setup(EventStatus.DONE, false, true);
    expect(trigger()).toBeNull();
  });

  it('renders the trigger for a DONE event when edit and delete are wired (standalone)', () => {
    setup(EventStatus.DONE, true, true);

    expect(trigger()).not.toBeNull();
  });
});
