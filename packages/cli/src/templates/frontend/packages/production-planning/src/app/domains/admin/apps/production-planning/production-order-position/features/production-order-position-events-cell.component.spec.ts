import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  ProductionPlanningProductionOrderPositionEventStatusEnum as EventStatus,
  type ProductionPlanningProductionOrderPosition,
} from '@src/src/app/aurora.types';
import {
  FlexRenderDirective,
  flexRenderComponent,
  type CellContext,
} from '@tanstack/angular-table';
import { ProductionOrderPositionEventsCell } from './production-order-position-events-cell.component';

function buildRow(statuses: EventStatus[]): ProductionPlanningProductionOrderPosition {
  return {
    id: 'position-1',
    events: statuses.map((status, index) => ({ id: `event-${index}`, status })),
  } as ProductionPlanningProductionOrderPosition;
}

/** Renders the cell through the real `FlexRenderDirective`, like `useDataTable` does. */
@Component({
  imports: [FlexRenderDirective],
  template: `
    <ng-container *flexRender="cellContent; props: context()" />
  `,
})
class EventsCellTestHost {
  readonly row = signal<ProductionPlanningProductionOrderPosition>(buildRow([]));
  readonly onRequestOpen = vi.fn();

  readonly context = (): CellContext<ProductionPlanningProductionOrderPosition, unknown> =>
    ({ row: { original: this.row() } }) as CellContext<
      ProductionPlanningProductionOrderPosition,
      unknown
    >;

  readonly cellContent = (
    _context: CellContext<ProductionPlanningProductionOrderPosition, unknown>,
  ) =>
    flexRenderComponent(ProductionOrderPositionEventsCell, {
      inputs: { onRequestOpen: this.onRequestOpen },
    });
}

describe('ProductionOrderPositionEventsCell', () => {
  let fixture: ComponentFixture<EventsCellTestHost>;

  function setup(statuses: EventStatus[]) {
    TestBed.configureTestingModule({
      imports: [
        EventsCellTestHost,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              'production-planning.production-order-position.EventsCount': 'Events: {{count}}',
              'production-planning.production-order-position.EventsCountRunning':
                'Events: {{count}} (in progress)',
            },
          },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
    });
    fixture = TestBed.createComponent(EventsCellTestHost);
    fixture.componentInstance.row.set(buildRow(statuses));
    fixture.detectChanges();
  }

  const button = (): HTMLButtonElement => fixture.nativeElement.querySelector('button');
  const badge = (): HTMLElement =>
    fixture.nativeElement.querySelector('[data-testid="events-badge"]');

  it('shows the number of events of the lot in the badge', () => {
    setup([EventStatus.DONE, EventStatus.DONE, EventStatus.DONE]);

    expect(badge().textContent?.trim()).toBe('3');
  });

  it('highlights the badge when at least one event is IN_PROGRESS', () => {
    setup([EventStatus.DONE, EventStatus.IN_PROGRESS]);

    expect(badge().dataset['running']).toBe('true');
    expect(badge().dataset['variant']).toBe('default');
    expect(button().getAttribute('aria-label')).toBe('Events: 2 (in progress)');
  });

  it('keeps the badge neutral when every event is DONE', () => {
    setup([EventStatus.DONE]);

    expect(badge().dataset['running']).toBe('false');
    expect(badge().dataset['variant']).toBe('secondary');
    expect(button().getAttribute('aria-label')).toBe('Events: 1');
  });

  it('still renders the button (with a zero badge) for a lot without events', () => {
    setup([]);

    expect(button()).not.toBeNull();
    expect(badge().textContent?.trim()).toBe('0');
  });

  it('asks the host to open the dialog with the row lot on click', () => {
    setup([EventStatus.DONE]);

    button().click();

    expect(fixture.componentInstance.onRequestOpen).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'position-1' }),
    );
  });

  it('re-renders the badge when the same cell instance is reused for another row', () => {
    setup([EventStatus.DONE]);

    fixture.componentInstance.row.set(buildRow([EventStatus.IN_PROGRESS, EventStatus.DONE]));
    fixture.detectChanges();

    expect(badge().textContent?.trim()).toBe('2');
    expect(badge().dataset['running']).toBe('true');
    expect(button().getAttribute('aria-label')).toBe('Events: 2 (in progress)');
  });
});
