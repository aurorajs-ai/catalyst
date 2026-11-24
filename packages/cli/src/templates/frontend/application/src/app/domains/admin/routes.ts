/**
 * @aurora-catalyst-generated
 * @source blueprint/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
import { Routes } from '@angular/router';
import { authenticationGuard } from '@aurora';
import { projectRoutes } from '../../project.composition';

export default [
  {
    path: '',
    canActivate: [authenticationGuard],
    canActivateChild: [authenticationGuard],
    loadComponent: () => import('./layout/layout.component'),
    children: [
      // The project's routes come first, so one of them can claim '/' (a landing redirect).
      ...projectRoutes,
      // The scaffold ships a placeholder home page at '/'. Replace it by generating
      // your first bounded context with the Aurora Catalyst CLI.
      {
        path: '',
        loadComponent: () => import('./home/home.component'),
      },
      {
        path: 'manual',
        loadComponent: () => import('../../../@aurora/modules/manual/manual.page'),
      },
      {
        path: 'manual/:chapterId',
        loadComponent: () => import('../../../@aurora/modules/manual/manual.page'),
      },
    ],
  },
] satisfies Routes;
