/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { DateCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ProductionPlanningProductionOrderPosition } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';
// #region AI customizations — equipments column formatting (design.md D13)
import { formatPositionEquipmentsLabel, type PositionEquipments } from './data-access/production-order-position.derive';
// #endregion

export const getProductionOrderPositionStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ProductionPlanningProductionOrderPosition>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('production-planning.production-order-position.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.productionOrderHeader?.code ?? '',
      id: 'productionOrderHeader.code',
      size: 220,
      minSize: 140,
      relation: { association: 'productionOrderHeader' },
      label: () =>
        translator?.translate(
          'production-planning.production-order-position.ProductionOrderHeader',
        ) ?? 'ProductionOrderHeader',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 120,
      label: () =>
        translator?.translate('production-planning.production-order-position.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'production-planning.production-order-position.Status' },
        }),
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('production-planning.production-order-position.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'batch',
      id: 'batch',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('production-planning.production-order-position.Batch') ?? 'Batch',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'roomIds',
      id: 'roomIds',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('production-planning.production-order-position.RoomIds') ?? 'RoomIds',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'equipments',
      id: 'equipments',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('production-planning.production-order-position.Equipments') ??
        'Equipments',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      // #region AI customizations — human-readable "equipo (formato)" text instead of the raw
      // jsonb array (design.md D13); the generated `${info.getValue()}` cell rendered
      // "[object Object]" for this column.
      cell: (info) => formatPositionEquipmentsLabel(info.getValue<PositionEquipments>()),
      // #endregion
    },
    {
      accessorKey: 'startDate',
      id: 'startDate',
      size: 140,
      label: () =>
        translator?.translate('production-planning.production-order-position.StartDate') ??
        'StartDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'endDate',
      id: 'endDate',
      size: 140,
      label: () =>
        translator?.translate('production-planning.production-order-position.EndDate') ?? 'EndDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: {} }),
    },
    {
      accessorKey: 'totalEstimatedWeight',
      id: 'totalEstimatedWeight',
      size: 100,
      label: () =>
        translator?.translate(
          'production-planning.production-order-position.TotalEstimatedWeight',
        ) ?? 'TotalEstimatedWeight',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'totalWeight',
      id: 'totalWeight',
      size: 100,
      label: () =>
        translator?.translate('production-planning.production-order-position.TotalWeight') ??
        'TotalWeight',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'totalProcessedWeight',
      id: 'totalProcessedWeight',
      size: 100,
      label: () =>
        translator?.translate(
          'production-planning.production-order-position.TotalProcessedWeight',
        ) ?? 'TotalProcessedWeight',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'totalDuration',
      id: 'totalDuration',
      size: 100,
      label: () =>
        translator?.translate('production-planning.production-order-position.TotalDuration') ??
        'TotalDuration',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) =>
        (row.accounts ?? [])
          .map((account) => account?.email)
          .filter(Boolean)
          .join(', '),
      id: 'accounts.email',
      size: 220,
      minSize: 140,
      relation: { association: 'accounts' },
      label: () =>
        translator?.translate('production-planning.production-order-position.Accounts') ??
        'Accounts',
      header: () =>
        translator?.translate('production-planning.production-order-position.Accounts') ??
        'Accounts',
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};

export const getProductionOrderPositionEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ProductionPlanningProductionOrderPosition>[] =>
  getProductionOrderPositionStandaloneColumns(properties).filter(
    (c) => c.id !== 'productionOrderHeader.code',
  );
