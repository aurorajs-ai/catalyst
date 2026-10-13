/**
 * Covers the scope logic of the operator dashboard (BR-PROD-EVENT-002): the
 * effect that reloads events must react to a change in the SET of live
 * position ids only — not to every socket push — and an in-flight request
 * must never be overwritten by a stale, later-arriving one.
 *
 * Strategy: instantiate the component directly via `TestBed.runInInjectionContext`
 * (no template render — the DOM is irrelevant to this logic) with stubbed
 * `ProductionDashboardSocketService`/`ProductionDashboardService`, and drive
 * `socket.positions` (a writable signal) plus manually-controlled `Subject`s
 * standing in for `getEventsForPositions` responses.
 */

import { signal, type WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { FinishEventFlowService } from '../../shared';
import { ProductionDashboardSocketService } from '../data-access/production-dashboard-socket.service';
import { ProductionDashboardService } from '../data-access/production-dashboard.service';
import type {
  DashboardPosition,
  DashboardPositionEvent,
} from '../data-access/production-dashboard.types';
import ProductionDashboardComponent from './production-dashboard.component';

function position(id: string): DashboardPosition {
  return { id } as unknown as DashboardPosition;
}

function event(id: string): DashboardPositionEvent {
  return { id } as unknown as DashboardPositionEvent;
}

function setup(): {
  component: ProductionDashboardComponent;
  positions: WritableSignal<DashboardPosition[]>;
  getEventsForPositions: ReturnType<typeof vi.fn>;
  subjects: Subject<DashboardPositionEvent[]>[];
} {
  const positions = signal<DashboardPosition[]>([]);
  const subjects: Subject<DashboardPositionEvent[]>[] = [];
  const getEventsForPositions = vi.fn(() => {
    const subject = new Subject<DashboardPositionEvent[]>();
    subjects.push(subject);
    return subject.asObservable();
  });

  TestBed.configureTestingModule({
    providers: [
      { provide: ActivatedRoute, useValue: { snapshot: { data: { data: { rooms: [] } } } } },
      {
        provide: ProductionDashboardService,
        useValue: {
          getEventsForPositions,
          getProcessesForPosition: vi.fn(),
          createEvent: vi.fn(),
          deleteEventById: vi.fn(),
        },
      },
      { provide: FinishEventFlowService, useValue: { start: vi.fn() } },
      { provide: TranslocoService, useValue: { translate: vi.fn((key: string) => key) } },
      {
        provide: ProductionDashboardSocketService,
        useValue: { positions, connected: signal(false), connect: vi.fn(), disconnect: vi.fn() },
      },
    ],
  });

  const component = TestBed.runInInjectionContext(() => new ProductionDashboardComponent());
  // Flush the constructor's initial effect run (empty live-id set) so every
  // test starts from a clean call count.
  TestBed.flushEffects();

  return { component, positions, getEventsForPositions, subjects };
}

describe('ProductionDashboardComponent — event-list scope (BR-PROD-EVENT-002)', () => {
  it('re-queries when the SET of live ids changes', () => {
    const { positions, getEventsForPositions } = setup();

    positions.set([position('pos-1')]);
    TestBed.flushEffects();
    expect(getEventsForPositions).toHaveBeenCalledTimes(1);
    expect(getEventsForPositions).toHaveBeenLastCalledWith(['pos-1']);

    positions.set([position('pos-1'), position('pos-2')]);
    TestBed.flushEffects();
    expect(getEventsForPositions).toHaveBeenCalledTimes(2);
    expect(getEventsForPositions).toHaveBeenLastCalledWith(['pos-1', 'pos-2']);
  });

  it('does NOT re-query on a same-set push (new array, same ids — a `positions:refresh` with no join/leave)', () => {
    const { positions, getEventsForPositions } = setup();

    positions.set([position('pos-1'), position('pos-2')]);
    TestBed.flushEffects();
    expect(getEventsForPositions).toHaveBeenCalledTimes(1);

    positions.set([position('pos-1'), position('pos-2')]);
    TestBed.flushEffects();
    expect(getEventsForPositions).toHaveBeenCalledTimes(1);
  });

  it('clears the events list and skips the query once the live-id set becomes empty', () => {
    const { component, positions, getEventsForPositions, subjects } = setup();

    positions.set([position('pos-1')]);
    TestBed.flushEffects();
    expect(getEventsForPositions).toHaveBeenCalledTimes(1);
    subjects[0].next([{ id: 'e1' }] as never);
    expect(component['events']()).toEqual([{ id: 'e1' }]);

    positions.set([]);
    TestBed.flushEffects();
    expect(getEventsForPositions).toHaveBeenCalledTimes(1);
    expect(component['events']()).toEqual([]);
  });

  it('a late response for a stale id set does not overwrite the latest one', () => {
    const { component, positions, subjects } = setup();

    positions.set([position('pos-1')]);
    TestBed.flushEffects();
    expect(subjects).toHaveLength(1);

    positions.set([position('pos-2')]);
    TestBed.flushEffects();
    expect(subjects).toHaveLength(2);

    // The newer request resolves first, the stale one arrives late — the
    // stale subject must have been unsubscribed already, so its `next` is a no-op.
    subjects[1].next([event('e2')]);
    subjects[0].next([event('e1')]);

    expect(component['events']()).toEqual([event('e2')]);
  });
});
