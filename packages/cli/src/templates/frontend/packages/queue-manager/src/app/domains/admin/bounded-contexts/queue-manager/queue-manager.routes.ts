import type { Routes } from '@angular/router';
import { permissionGuard } from '@aurora';

export const queueManagerRoutes: Routes = [
  {
    path: '',
    canActivate: [permissionGuard('queue-manager.access')],
    loadComponent: () => import('./queue/features/queue-list.component'),
  },
  {
    path: 'queue/:name',
    canActivate: [permissionGuard('queue-manager.access')],
    loadComponent: () => import('./queue/features/queue-detail.component'),
  },
];
