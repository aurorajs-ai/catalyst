/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { DateCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type SapIntegrationSapEventLog } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getSapEventLogStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<SapIntegrationSapEventLog>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('sap-integration.sap-event-log.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'eventId',
      id: 'eventId',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('sap-integration.sap-event-log.EventId') ?? 'EventId',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'type',
      id: 'type',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('sap-integration.sap-event-log.Type') ?? 'Type',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'time',
      id: 'time',
      size: 165,
      label: () => translator?.translate('sap-integration.sap-event-log.Time') ?? 'Time',
      sortable: true,
      filterable: true,
      filter: { type: 'dateTime' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'source',
      id: 'source',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('sap-integration.sap-event-log.Source') ?? 'Source',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'payload',
      id: 'payload',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('sap-integration.sap-event-log.Payload') ?? 'Payload',
      sortable: true,
      searchable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 120,
      label: () => translator?.translate('sap-integration.sap-event-log.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['RECEIVED', 'PROCESSED', 'DEAD_LETTERED'],
        i18nPrefix: 'sap-integration.sap-event-log.Status',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'sap-integration.sap-event-log.Status' },
        }),
    },
    {
      accessorKey: 'attempts',
      id: 'attempts',
      size: 100,
      label: () => translator?.translate('sap-integration.sap-event-log.Attempts') ?? 'Attempts',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'lastAttemptAt',
      id: 'lastAttemptAt',
      size: 165,
      label: () =>
        translator?.translate('sap-integration.sap-event-log.LastAttemptAt') ?? 'LastAttemptAt',
      sortable: true,
      filterable: true,
      filter: { type: 'dateTime' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'connectionId',
      id: 'connectionId',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('sap-integration.sap-event-log.ConnectionId') ?? 'ConnectionId',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
