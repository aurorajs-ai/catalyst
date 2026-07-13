import type { ResolveFn } from '@angular/router';
import { queryGet } from '@aurora';
import { forkJoin } from 'rxjs';
import {
  fields as roomFields,
  getQuery as getRoomsQuery,
} from '../../room/data-access/room.graphql';
import type { DashboardRoom, ProductionDashboardResolvedData } from './production-dashboard.types';

/**
 * Pre-loads only the HTTP relations the dashboard needs at open time (rooms,
 * for batch-detail names and the event form's room select). Positions arrive
 * via WebSocket after `connect()`; events load lazily per selected batch.
 */
export const productionDashboardResolver: ResolveFn<ProductionDashboardResolvedData> = () =>
  forkJoin({
    rooms: queryGet<DashboardRoom>(getRoomsQuery, 'objects', roomFields),
  });
