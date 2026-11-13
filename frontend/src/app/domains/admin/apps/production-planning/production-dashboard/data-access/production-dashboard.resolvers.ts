import type { ResolveFn } from '@angular/router';
import { queryGet } from '@aurora';
import { forkJoin, map } from 'rxjs';
import { getQuery as getRoomsQuery } from '../../room';
import type { DashboardRoom, ProductionDashboardResolvedData } from './production-dashboard.types';

/**
 * Pre-loads only the HTTP relations the dashboard needs at open time (rooms,
 * for batch-detail names and the event form's room select). Positions arrive
 * via WebSocket after `connect()`; events load lazily per selected batch.
 *
 * `queryGet` infers its row type from room.graphql's `getQuery` fragment (nullable fields
 * optional per `typescript-operations`); cast through to `DashboardRoom` (a `Pick` of the
 * fields this dashboard actually reads) — type-only narrowing, not a runtime change.
 */
export const productionDashboardResolver: ResolveFn<ProductionDashboardResolvedData> = () =>
  forkJoin({
    rooms: queryGet(getRoomsQuery, 'objects', {
      query: { order: [{ field: 'name', dir: 'asc' }] },
    }).pipe(map((rows) => rows as DashboardRoom[])),
  });
