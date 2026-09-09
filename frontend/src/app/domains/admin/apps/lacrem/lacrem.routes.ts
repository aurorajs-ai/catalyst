/**
 * @aurora-catalyst-generated
 * @source cliter/lacrem
 *
 * MANUALLY MAINTAINED — codegen drift fix (solution mode).
 * El generador emite rutas `shipment/new` y `shipment/edit/:id` que importan un
 * `shipment-detail.component` que NO se genera en detailMode:dialog (el form se abre en
 * diálogo desde la lista). Se han eliminado a mano para que el build compile.
 * ⚠️ Un `catalyst generate front --force` (o regen tras borrar este fichero) RE-ROMPE esto:
 * vuelve a aplicar la poda. Bug del generador (no es exclusivo de dialog: iam/tenant tiene
 * el mismo `front:` y genera bien). Detalle: `cliter/lacrem/CONTEXT.md` (bullet "Drift de codegen
 * (frontend)").
 */
import type { Routes } from '@angular/router';
import { shipmentListResolver } from './shipment/data-access/shipment.resolvers';

export const lacremRoutes: Routes = [
  {
    path: 'shipment',
    loadComponent: () => import('./shipment/features/shipment-list.component'),
    resolve: { pagination: shipmentListResolver },
  },
];
