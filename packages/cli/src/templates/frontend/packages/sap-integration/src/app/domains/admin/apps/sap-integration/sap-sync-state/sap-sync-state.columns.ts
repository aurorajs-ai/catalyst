/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { DateCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type SapIntegrationSapSyncState } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getSapSyncStateStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<SapIntegrationSapSyncState>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('sap-integration.sap-sync-state.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'connectionId',
      id: 'connectionId',
      size: 200,
      minSize: 100,
      label: () =>
        translator?.translate('sap-integration.sap-sync-state.ConnectionId') ?? 'ConnectionId',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'entityType',
      id: 'entityType',
      size: 300,
      minSize: 120,
      label: () =>
        translator?.translate('sap-integration.sap-sync-state.EntityType') ?? 'EntityType',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'lastSyncAt',
      id: 'lastSyncAt',
      size: 165,
      minSize: 120,
      label: () =>
        translator?.translate('sap-integration.sap-sync-state.LastSyncAt') ?? 'LastSyncAt',
      sortable: true,
      filterable: true,
      filter: { type: 'dateTime' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'processedCount',
      id: 'processedCount',
      size: 100,
      label: () =>
        translator?.translate('sap-integration.sap-sync-state.ProcessedCount') ?? 'ProcessedCount',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'failedCount',
      id: 'failedCount',
      size: 100,
      label: () =>
        translator?.translate('sap-integration.sap-sync-state.FailedCount') ?? 'FailedCount',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
