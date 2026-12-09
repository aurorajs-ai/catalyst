/**
 * @aurora-catalyst-generated
 * @source blueprint/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
import type { EnvironmentProviders, Provider } from '@angular/core';
import { CustomFieldCatalogService } from '@aurora/components/custom-field-capture-form/custom-field-catalog.service';
import { DataTableLayoutStore } from '@aurora/components/data-table/services/data-table-layout-store';
import { DataTableViewsStore } from '@aurora/components/data-table/services/data-table-views-store';
import { SessionStorageDataTableLayoutStore } from '@aurora/components/data-table/services/session-storage-data-table-layout-store';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { CommandPaletteAssistant } from '@aurora/modules/command-palette/command-palette-assistant';
import { HelpAssistantEntry } from '@aurora/modules/manual';
import { CurrentAccountIamAdapter } from './domains/admin/apps/iam/account/adapters';
import { ToolsCommandPaletteAssistant } from './domains/admin/apps/tools/assistant/tools-command-palette-assistant';
import { ToolsHelpAssistantEntry } from './domains/admin/apps/tools/assistant/tools-help-assistant-entry';
import { CustomFieldCatalogToolsAdapter } from './domains/admin/apps/tools/custom-field-definition/data-access/custom-field-catalog.adapter';
import { TableViewToolsStore } from './domains/admin/apps/tools/table-view/data-access/table-view-tools-store';
import { projectProviders } from './project.composition';
/**
 * One provider per framework port that the scaffold or a package binds. The scaffold's default
 * adapter stays until a package binds the token. The project's own providers come from
 * `project.composition.ts` last, so they win (Angular resolves a token to its last provider).
 */
export const auroraPortProviders: Array<EnvironmentProviders | Provider> = [
  { provide: CurrentAccountService, useClass: CurrentAccountIamAdapter },
  { provide: DataTableLayoutStore, useClass: SessionStorageDataTableLayoutStore },
  { provide: DataTableViewsStore, useClass: TableViewToolsStore },
  { provide: CustomFieldCatalogService, useClass: CustomFieldCatalogToolsAdapter },
  { provide: HelpAssistantEntry, useClass: ToolsHelpAssistantEntry },
  { provide: CommandPaletteAssistant, useClass: ToolsCommandPaletteAssistant },
  ...projectProviders,
];
