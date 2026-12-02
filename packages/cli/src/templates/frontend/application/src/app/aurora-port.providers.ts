/**
 * @aurora-catalyst-generated
 * @source blueprint/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
import type { EnvironmentProviders, Provider } from '@angular/core';
import { DataTableLayoutStore } from '@aurora/components/data-table/services/data-table-layout-store';
import { DataTableViewsStore } from '@aurora/components/data-table/services/data-table-views-store';
import { NoDataTableViewsStore } from '@aurora/components/data-table/services/no-data-table-views-store';
import { SessionStorageDataTableLayoutStore } from '@aurora/components/data-table/services/session-storage-data-table-layout-store';
import {
  AnonymousCurrentAccountAdapter,
  CurrentAccountService,
} from '@aurora/modules/authentication';
import { projectProviders } from './project.composition';
/**
 * One provider per framework port that the scaffold or a package binds. The scaffold's default
 * adapter stays until a package binds the token. The project's own providers come from
 * `project.composition.ts` last, so they win (Angular resolves a token to its last provider).
 */
export const auroraPortProviders: Array<EnvironmentProviders | Provider> = [
  { provide: CurrentAccountService, useClass: AnonymousCurrentAccountAdapter },
  { provide: DataTableLayoutStore, useClass: SessionStorageDataTableLayoutStore },
  { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
  ...projectProviders,
];
