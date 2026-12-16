import { Routes } from '@angular/router';
import { unsavedChangesGuard } from '@aurora/modules/unsaved-changes';

export const itemResolutionRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/item-list/item-list.page').then((module) => module.ItemListPage),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./features/item-detail/item-detail.page').then((module) => module.ItemDetailPage),
  },
  {
    path: ':id/resolve',
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () =>
      import('./features/item-resolve/item-resolve.page').then((module) => module.ItemResolvePage),
  },
];
