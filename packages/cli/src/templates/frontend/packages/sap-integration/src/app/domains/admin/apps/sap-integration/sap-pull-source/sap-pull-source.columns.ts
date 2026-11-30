/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { BooleanCell, DateCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type SapIntegrationSapPullSource } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getSapPullSourceStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<SapIntegrationSapPullSource>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('sap-integration.sap-pull-source.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'businessObjectCode',
      id: 'businessObjectCode',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('sap-integration.sap-pull-source.BusinessObjectCode') ??
        'BusinessObjectCode',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'service',
      id: 'service',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('sap-integration.sap-pull-source.Service') ?? 'Service',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'entitySet',
      id: 'entitySet',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('sap-integration.sap-pull-source.EntitySet') ?? 'EntitySet',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'keyField',
      id: 'keyField',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('sap-integration.sap-pull-source.KeyField') ?? 'KeyField',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'expand',
      id: 'expand',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('sap-integration.sap-pull-source.Expand') ?? 'Expand',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'select',
      id: 'select',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('sap-integration.sap-pull-source.Select') ?? 'Select',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'creationDateField',
      id: 'creationDateField',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('sap-integration.sap-pull-source.CreationDateField') ??
        'CreationDateField',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'creationTimeField',
      id: 'creationTimeField',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('sap-integration.sap-pull-source.CreationTimeField') ??
        'CreationTimeField',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'changeDateField',
      id: 'changeDateField',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('sap-integration.sap-pull-source.ChangeDateField') ??
        'ChangeDateField',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'changeTimeField',
      id: 'changeTimeField',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('sap-integration.sap-pull-source.ChangeTimeField') ??
        'ChangeTimeField',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'pageSize',
      id: 'pageSize',
      size: 100,
      label: () => translator?.translate('sap-integration.sap-pull-source.PageSize') ?? 'PageSize',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'intervalMinutes',
      id: 'intervalMinutes',
      size: 100,
      label: () =>
        translator?.translate('sap-integration.sap-pull-source.IntervalMinutes') ??
        'IntervalMinutes',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'overlapSeconds',
      id: 'overlapSeconds',
      size: 100,
      label: () =>
        translator?.translate('sap-integration.sap-pull-source.OverlapSeconds') ?? 'OverlapSeconds',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'maxAttempts',
      id: 'maxAttempts',
      size: 100,
      label: () =>
        translator?.translate('sap-integration.sap-pull-source.MaxAttempts') ?? 'MaxAttempts',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'retentionDays',
      id: 'retentionDays',
      size: 100,
      label: () =>
        translator?.translate('sap-integration.sap-pull-source.RetentionDays') ?? 'RetentionDays',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isActive',
      id: 'isActive',
      size: 100,
      label: () => translator?.translate('sap-integration.sap-pull-source.IsActive') ?? 'IsActive',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'watermarkDate',
      id: 'watermarkDate',
      size: 140,
      label: () =>
        translator?.translate('sap-integration.sap-pull-source.WatermarkDate') ?? 'WatermarkDate',
      sortable: true,
      filterable: true,
      filter: { type: 'date' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'watermarkTime',
      id: 'watermarkTime',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('sap-integration.sap-pull-source.WatermarkTime') ?? 'WatermarkTime',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'creationWatermarkDate',
      id: 'creationWatermarkDate',
      size: 140,
      label: () =>
        translator?.translate('sap-integration.sap-pull-source.CreationWatermarkDate') ??
        'CreationWatermarkDate',
      sortable: true,
      filterable: true,
      filter: { type: 'date' },
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'creationWatermarkTime',
      id: 'creationWatermarkTime',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('sap-integration.sap-pull-source.CreationWatermarkTime') ??
        'CreationWatermarkTime',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
