/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ProductionPlanningProductionOrderHeader } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getProductionOrderHeaderStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ProductionPlanningProductionOrderHeader>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () =>
        translator?.translate('production-planning.production-order-header.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.productionCenter?.name ?? '',
      id: 'productionCenter.name',
      size: 220,
      minSize: 140,
      relation: { association: 'productionCenter' },
      label: () =>
        translator?.translate('production-planning.production-order-header.ProductionCenter') ??
        'ProductionCenter',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('production-planning.production-order-header.Code') ?? 'Code',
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
        translator?.translate('production-planning.production-order-header.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'production-planning.production-order-header.Status' },
        }),
    },
    {
      accessorFn: (row) => row.product?.name ?? '',
      id: 'product.name',
      size: 220,
      minSize: 140,
      relation: { association: 'product' },
      label: () =>
        translator?.translate('production-planning.production-order-header.Product') ?? 'Product',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'estimatedStartDate',
      id: 'estimatedStartDate',
      size: 140,
      label: () =>
        translator?.translate('production-planning.production-order-header.EstimatedStartDate') ??
        'EstimatedStartDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'estimatedEndDate',
      id: 'estimatedEndDate',
      size: 140,
      label: () =>
        translator?.translate('production-planning.production-order-header.EstimatedEndDate') ??
        'EstimatedEndDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'startDate',
      id: 'startDate',
      size: 140,
      label: () =>
        translator?.translate('production-planning.production-order-header.StartDate') ??
        'StartDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'endDate',
      id: 'endDate',
      size: 140,
      label: () =>
        translator?.translate('production-planning.production-order-header.EndDate') ?? 'EndDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'totalEstimatedWeight',
      id: 'totalEstimatedWeight',
      size: 100,
      label: () =>
        translator?.translate('production-planning.production-order-header.TotalEstimatedWeight') ??
        'TotalEstimatedWeight',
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
        translator?.translate('production-planning.production-order-header.TotalWeight') ??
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
        translator?.translate('production-planning.production-order-header.TotalProcessedWeight') ??
        'TotalProcessedWeight',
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
        translator?.translate('production-planning.production-order-header.TotalDuration') ??
        'TotalDuration',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
