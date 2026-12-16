/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type AuditingDataChange } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
// #region AI customizations
import { DateCell } from '@aurora';
// #endregion

export const getDataChangeStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<AuditingDataChange>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('auditing.data-change.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'event',
      id: 'event',
      size: 120,
      label: () => translator?.translate('auditing.data-change.Event') ?? 'Event',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: [
          'CREATED',
          'BULK_CREATED',
          'UPDATED',
          'BULK_UPDATED',
          'UPSERTED',
          'DELETED',
          'BULK_DELETED',
        ],
        i18nPrefix: 'auditing.data-change.Event',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'auditing.data-change.Event' } }),
    },
    {
      accessorKey: 'modelPath',
      id: 'modelPath',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('auditing.data-change.ModelPath') ?? 'ModelPath',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'modelName',
      id: 'modelName',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('auditing.data-change.ModelName') ?? 'ModelName',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'oldValue',
      id: 'oldValue',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('auditing.data-change.OldValue') ?? 'OldValue',
      sortable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'newValue',
      id: 'newValue',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('auditing.data-change.NewValue') ?? 'NewValue',
      sortable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'actorKind',
      id: 'actorKind',
      size: 120,
      label: () => translator?.translate('auditing.data-change.ActorKind') ?? 'ActorKind',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['ACCOUNT', 'SYSTEM', 'ANONYMOUS'],
        i18nPrefix: 'auditing.data-change.ActorKind',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'auditing.data-change.ActorKind' } }),
    },
    {
      accessorKey: 'actorId',
      id: 'actorId',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('auditing.data-change.ActorId') ?? 'ActorId',
      sortable: true,
      searchable: true,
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
      label: () => translator?.translate('auditing.data-change.TenantIds') ?? 'TenantIds',
      sortable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'correlationId',
      id: 'correlationId',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('auditing.data-change.CorrelationId') ?? 'CorrelationId',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    // #region AI customizations
    // The generator leaves out timestamp and id-typed columns; the history of an entity is read
    // by date and by record id, so both are declared here.
    {
      accessorKey: 'auditableId',
      id: 'auditableId',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('auditing.data-change.AuditableId') ?? 'AuditableId',
      sortable: true,
      filterable: true,
      filter: { type: 'id' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'createdAt',
      id: 'createdAt',
      size: 165,
      label: () => translator?.translate('auditing.data-change.CreatedAt') ?? 'CreatedAt',
      sortable: true,
      filterable: true,
      filter: { type: 'dateTime' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    // #endregion
  ];
};
