import type { Routes } from '@angular/router';

export const queueManagerRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./queue/features/queue-list.component'),
  },
  {
    path: 'queue/:name',
    loadComponent: () => import('./queue/features/queue-detail.component'),
  },
];
