/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { DateCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type SapIntegrationSapSyncError } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getSapSyncErrorStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<SapIntegrationSapSyncError>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'source',
      id: 'source',
      size: 140,
      label: () => translator?.translate('sap-integration.sap-sync-error.Source') ?? 'Source',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['EVENT_MESH', 'POLLING'],
        i18nPrefix: 'sap-integration.sap-sync-error.Source',
      },
      exportable: true,
      cell: (info) => {
        const value = info.getValue<string>() ?? '';
        const label =
          translator?.translate(`sap-integration.sap-sync-error.SourceValues.${value}`) ?? value;
        const colorClass =
          value === 'EVENT_MESH'
            ? 'bg-blue-500/10 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400'
            : 'bg-amber-500/10 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400';
        return `<span class="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${colorClass}">${label}</span>`;
      },
    },
    {
      accessorKey: 'entityType',
      id: 'entityType',
      size: 180,
      minSize: 120,
      label: () =>
        translator?.translate('sap-integration.sap-sync-error.EntityType') ?? 'Entity Type',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'entityKey',
      id: 'entityKey',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('sap-integration.sap-sync-error.EntityKey') ?? 'Entity Key',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? '—'}`,
    },
    {
      accessorKey: 'stage',
      id: 'stage',
      size: 120,
      label: () => translator?.translate('sap-integration.sap-sync-error.Stage') ?? 'Stage',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['FETCH', 'PROJECT'],
        i18nPrefix: 'sap-integration.sap-sync-error.Stage',
      },
      exportable: true,
      cell: (info) => {
        const value = info.getValue<string>() ?? '';
        const label =
          translator?.translate(`sap-integration.sap-sync-error.StageValues.${value}`) ?? value;
        const colorClass =
          value === 'FETCH'
            ? 'bg-orange-500/10 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400'
            : 'bg-red-500/10 text-red-700 dark:bg-red-500/20 dark:text-red-400';
        return `<span class="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${colorClass}">${label}</span>`;
      },
    },
    {
      accessorKey: 'errorMessage',
      id: 'errorMessage',
      size: 380,
      minSize: 200,
      label: () =>
        translator?.translate('sap-integration.sap-sync-error.ErrorMessage') ?? 'Error Message',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => {
        const value = info.getValue<string>() ?? '';
        return `<span class="block max-w-[360px] truncate" title="${value.replace(/"/g, '&quot;')}">${value}</span>`;
      },
    },
    {
      accessorKey: 'occurredAt',
      id: 'occurredAt',
      size: 160,
      label: () =>
        translator?.translate('sap-integration.sap-sync-error.OccurredAt') ?? 'Occurred At',
      sortable: true,
      filterable: true,
      filter: { type: 'dateTime' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
  ];
};
