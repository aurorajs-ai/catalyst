/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import { DateCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type AuditingHttpCommunication } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getHttpCommunicationStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<AuditingHttpCommunication>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('auditing.http-communication.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'system',
      id: 'system',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('auditing.http-communication.System') ?? 'System',
      sortable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'captureLevel',
      id: 'captureLevel',
      size: 120,
      label: () =>
        translator?.translate('auditing.http-communication.CaptureLevel') ?? 'CaptureLevel',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['METADATA', 'PAYLOAD'],
        i18nPrefix: 'auditing.http-communication.CaptureLevel',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'auditing.http-communication.CaptureLevel' },
        }),
    },
    {
      accessorKey: 'method',
      id: 'method',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('auditing.http-communication.Method') ?? 'Method',
      sortable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'url',
      id: 'url',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('auditing.http-communication.Url') ?? 'Url',
      sortable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 100,
      label: () => translator?.translate('auditing.http-communication.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'durationMs',
      id: 'durationMs',
      size: 100,
      label: () => translator?.translate('auditing.http-communication.DurationMs') ?? 'DurationMs',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'error',
      id: 'error',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('auditing.http-communication.Error') ?? 'Error',
      sortable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'actorKind',
      id: 'actorKind',
      size: 120,
      label: () => translator?.translate('auditing.http-communication.ActorKind') ?? 'ActorKind',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['ACCOUNT', 'SYSTEM', 'ANONYMOUS'],
        i18nPrefix: 'auditing.http-communication.ActorKind',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'auditing.http-communication.ActorKind' },
        }),
    },
    {
      accessorKey: 'actorId',
      id: 'actorId',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('auditing.http-communication.ActorId') ?? 'ActorId',
      sortable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'tenantIds',
      id: 'tenantIds',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('auditing.http-communication.TenantIds') ?? 'TenantIds',
      sortable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'correlationId',
      id: 'correlationId',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('auditing.http-communication.CorrelationId') ?? 'CorrelationId',
      sortable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'businessKey',
      id: 'businessKey',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('auditing.http-communication.BusinessKey') ?? 'BusinessKey',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'startedAt',
      id: 'startedAt',
      size: 165,
      label: () => translator?.translate('auditing.http-communication.StartedAt') ?? 'StartedAt',
      sortable: true,
      filterable: true,
      filter: { type: 'dateTime' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    // #region AI customizations
    // The list search is a `contains` match ORed over every `searchable` column, so a business key
    // would also match URLs and errors that mention it. Only `businessKey` is searchable here
    // (`system` stays a filter); the generator marks the other text columns, so a regen must
    // reconcile this back.
    // #endregion
  ];
};
